# 消耗品のアイコン。薬瓶、香、丸薬、火炎瓶など。色は js/goods.js の tint に合わせる
import math
import numpy as np
from kit3 import *
from item import shape, item, Sub, Clay

GLASS, CORK, GOLD, PAPER, ROPE = '#d8ecf4', '#b07c48', '#e8b84a', '#f2e4c0', '#c8a060'
def liquid(col, dark=None): return Sub(('gem', col), ('gem', mix(col, '#ffffff', .5)), dark=('gem', dark or mix(col, '#1a1030', .42)))
def shine(s, x, z, h, y=-5.4, w=.55): s.ball((x, y, z), w, '#ffffff', 'glow', 8, (1, .5, h))
def ribbon(s, z, r, col): s.lathe([(r * .96, z - .55), (r * 1.14, z), (r * .96, z + .55)], col, 'cloth'); [s.tube([(d * .4, -r - .2, z), (d * 1.8, -r - .9, z - 1.2), (d * 2.4, -r - .8, z - 3.4)], [.55, .5, .35], col, 'cloth', 6, 3) for d in (-1, 1)]
def leafs(s, c, dirs, L, w, col, mat='leaf'): s.cards(np.tile(c, (len(dirs), 1)), np.tile((0, -1., .25), (len(dirs), 1)), np.array(dirs, float), L, w, col, mat, fold=.3, tip=1.2)

@shape
def vial(s, m, prof='round', level=.7, stop='cork', band=None, tag=False, star=False):
    """薬瓶。prof は瓶の形、level は液面の高さ、stop は栓の種類"""
    P = dict(round=[(0, -6), (3.6, -5.9), (5.8, -3.6), (6.3, -.6), (5.4, 2.2), (3.2, 4.2), (1.9, 5.2), (1.8, 7.4)], tall=[(0, -7), (3.9, -6.9), (4.3, -6), (4.3, 2.6), (3.4, 4.4), (1.8, 5.6), (1.7, 7.4)], wide=[(0, -5), (6.4, -4.9), (7.2, -3.6), (6.6, -.6), (4.2, 2.8), (2.2, 4.2), (1.9, 6.4)], drop=[(0, -7.4), (3, -6.8), (5.2, -4.6), (5.6, -2), (4.6, 1), (2.6, 4), (1.5, 6), (1.3, 7.6)], cut=[(0, -6.6), (3.4, -6.6), (6, -2.6), (5.4, 2), (2.4, 4.8), (1.8, 5.4), (1.8, 7.2)])[prof]
    n = 6 if prof == 'cut' else 24; z0, z1 = P[0][1], 4.4; zl = z0 + (z1 - z0) * level; L = []
    for (r, z), (r2, q) in zip(P, P[1:]):
        L.append((r, z, m.main[1] if z < zl else GLASS))
        if z < zl <= q: k = r + (r2 - r) * (zl - z) / (q - z); L += [(k, zl, m.main[1]), (k, zl + .02, m.edge[1]), (k * .99, zl + .7, m.edge[1]), (k * .985, zl + .72, GLASS)]
    L.append((*P[-1], GLASS)); s.lathe(L, GLASS, 'gem', n=n, smooth=n > 6); r, z = P[-1]
    s.lathe([(r, z - .5), (r + .8, z), (r + .7, z + .8), (0, z + .9)], GLASS, 'gem')
    if stop == 'cork': s.lathe([(r * .95, z + .5), (r * 1.08, z + 2.6), (0, z + 2.8)], CORK, 'wood')
    if stop == 'gold': s.lathe([(r * 1.1, z + .4), (r * 1.3, z + 1.2), (r * .6, z + 2)], GOLD, 'gold'); s.ball((0, 0, z + 3), 1.5, GOLD, 'gold', 12)
    if stop == 'gem': s.lathe([(r * 1.3, z + .3), (r * 1.4, z + 1.1), (0, z + 1.3)], GOLD, 'gold'); s.gem((0, 0, z + 1), 1.7, 4.2, m.edge[1])
    if band: ribbon(s, P[-2][1] + .7, P[-2][0] + .2, band)
    if tag: s.slab([(-2.6, -6.6, -3.6), (2.6, -6.6, -3.6), (2.6, -6.6, .4), (-2.6, -6.6, .4)], .25, PAPER, 'cloth'); s.slab([(-.55, -7, -2.9), (.55, -7, -2.9), (.55, -7, -.3), (-.55, -7, -.3)], .2, m.dark[1], 'cloth'); s.slab([(-1.6, -7.05, -2.1), (1.6, -7.05, -2.1), (1.6, -7.05, -1.1), (-1.6, -7.05, -1.1)], .2, m.dark[1], 'cloth')
    if star: s.gem((0, -6.3, -2.6), 1.2, 3.4, '#ffffff', (0, 0, 1))
    shine(s, -3.2 if prof != 'tall' else -2.4, 1. if prof != 'tall' else 1.8, 2.6, -4.6)

@shape
def censer(s, m, top='leaf', smoke=True):
    """香炉。上から煙が立つ"""
    s.lathe([(0, -7), (3.6, -7), (3.2, -6), (2, -5.4), (4.8, -4.4), (6.6, -2), (6.8, .4), (7.4, .8), (7.4, 1.6), (6.4, 1.8)], m.main[1], 'metal'); s.lathe([(6.7, -.9), (7.1, -.5), (6.8, -.1)], GOLD, 'gold'); s.lathe([(6.4, 1.6), (5.8, 3), (3.6, 4.6), (1.4, 5.2), (0, 5.3)], m.dark[1], 'metal'); s.ball((0, 0, 6), 1.2, GOLD, 'gold', 12)
    for x in (-1, 1): s.ball((x * 7.6, 0, -1.2), 1.1, GOLD, 'gold', 10)
    for x in (-3, 0, 3): s.ball((x, -5.4 if x else -6., 2.9), .8, m.edge[1], 'glow', 8)
    if top == 'leaf': leafs(s, (0, -6.8, -3), [(-.9, 0, .5), (0, 0, 1), (.9, 0, .5)], 3.4, 1.2, m.edge[1])
    if top == 'star': s.gem((0, -7, -3.8), 1.3, 3.8, m.edge[1])
    if top == 'moon': s.tube([(1.4, -6.9, -.6), (-.9, -7, -1.2), (-1., -7, -3), (1.4, -6.6, -3.6)], [.2, .8, .8, .2], m.edge[1], 'glow', 8, 5)
    if top == 'eye': s.ball((0, -6.4, -2.2), 1.7, m.edge[1], 'glow', 12, (1.3, .5, .8)); s.ball((0, -7.3, -2.2), .7, m.dark[1], 'dark', 8, (.6, .5, 1.1))
    if smoke:
        for d, h in ((-1, 7), (1, 9)): s.tube([(d * 1.4, 1, 6), (d * 3.2, 1, 8 + h * .1), (d * .8, 1, 6.4 + h * .55), (d * 3.4, 1, 6 + h)], [.5, .95, .8, .2], mix(m.edge[1], '#ffffff', .35), 'silk', 8, 5)

@shape
def cone(s, m, n=3):
    """香木の束と、立ちのぼる香り。範囲回復のお香"""
    s.lathe([(0, -6.8), (6.4, -6.8), (7.6, -5.4), (7.4, -4.8), (6.2, -5.2)], '#c87848', 'wood')
    for x, y, h in ((-3.1, 0, 7), (3.1, 0, 7), (0, -2.4, 9.6))[:n]: s.lathe([(2.7, -5.4), (2.5, -4.6), (.5, -5.4 + h), (0, -5.2 + h)], m.main[1], 'cloth', (x, y, 0)); s.lathe([(2.35, 0), (2.2, .8)], m.edge[1], 'cloth', (x, y, -3.6)); s.ball((x, y, -5.2 + h), .75, '#ffcf6a', 'glow', 8)
    for x, a in ((-3.1, -1), (3.1, 1), (0, .8)): z = 1.8 if x else 4.6; s.tube([(x, 0, z), (x + a * 1.6, 0, z + 1.6), (x - a * .8, 0, z + 3.6), (x + a * 1.2, 0, z + 5.6)], [.35, .8, .7, .15], mix(m.edge[1], '#ffffff', .3), 'silk', 8, 5)

@shape
def tea(s, m):
    """湯気の立つ茶碗"""
    s.lathe([(0, -6), (3, -6), (3.2, -5), (5.4, -3.6), (6.9, 0), (7.1, 2.4), (6.6, 2.5), (6.2, 1.4), (0, 1.5, m.main[1])], '#f2ead8', 'bone'); s.lathe([(6.6, -1.4), (7.05, -.9), (7.05, .2), (6.95, .6)], '#4878b0', 'bone'); s.lathe([(0, 1.7), (5.8, 1.9)], m.main[1], 'gem')
    s.lathe([(4, -7), (7.8, -6.8), (8.6, -5.9), (4, -6.2)], '#a86840', 'wood'); leafs(s, (.6, -2, 2.3), [(-.8, 0, .5), (.9, 0, .55)], 3, 1.1, '#4fae5c')
    for x, d in ((-2.6, 1), (2.4, -1)): s.tube([(x, 1, 3.4), (x + d * 1.4, 1, 5.2), (x - d * .8, 1, 7.2), (x + d * .8, 1, 9.4)], [.3, .8, .7, .15], '#eefaf8', 'silk', 8, 5)

@shape
def bundle(s, m):
    """紙帯で束ねた薬草"""
    s.tube([(-1, 0, -8), (-.4, 0, -3), (0, 0, 3)], [.8, .7, .5], m.dark[1], 'leaf', 8); s.tube([(1.2, 0, -7.6), (.6, 0, -3), (0, 0, 0)], [.7, .6, .4], m.dark[1], 'leaf', 8)
    for y, D, L, w, c in ((.8, [(-.9, 0, .9), (.9, 0, .9), (0, 0, 1)], 10.5, 2.7, m.main[1]), (-.8, [(-1, 0, .35), (1, 0, .35), (-.45, 0, 1), (.45, 0, 1)], 8.2, 2.3, m.edge[1])): leafs(s, (0, y, -2.2), D, L, w, c)
    s.lathe([(1.5, -4.6), (1.9, -4.2), (1.9, -2.2), (1.5, -1.8)], PAPER, 'cloth'); s.lathe([(1.95, -3.5), (2.1, -3.2), (1.95, -2.9)], '#d04838', 'cloth')

@shape
def lily(s, m):
    """鈴蘭"""
    s.cards(np.array([(-1, 1, -7.6), (.4, 1.4, -7.6)]), np.array([(.3, -1, .1), (-.3, -1, .1)]), np.array([(-.5, 0, 1), (.32, 0, 1)]), np.array([13, 14.5]), np.array([3, 3]), ['#3f9a58', '#54b468'][0], 'leaf', fold=.4)
    Q = [(-.4, 0, -7.6), (-1.4, 0, 0), (.6, 0, 6), (5.4, 0, 7.6), (8, 0, 5.6)]; s.tube(Q, [.6, .55, .5, .4, .25], '#7cc86c', 'leaf', 8)
    for x, z, k, y in ((-1.6, 2.2, .95, -1), (2, 5.8, 1.05, -2.4), (5.6, 6.6, .95, -1), (8.4, 4.2, .8, -2.4)): s.tube([(x, 0, z + 1.4), (x, y, z)], .3, '#7cc86c', 'leaf', 6, 2); s.lathe([(0, 0), (1.1 * k, -.4 * k), (1.6 * k, -1.7 * k), (1.5 * k, -2.9 * k), (2.3 * k, -4 * k), (1.4 * k, -3.6 * k)], '#fbfff8' if y < -2 else '#d0e4e0', 'silk', (x, y, z), n=16); s.ball((x, y - .3, z - 4.1 * k), .6, '#f0c848', 'glow', 8)

@shape
def pouch(s, m):
    """薬包。口を紐で結んだ小瓶入りの袋"""
    c = Clay(.3, 1.); c.ball((0, 0, -2.6), (6.2, 5, 4.9), m.main[1], mat='cloth'); c.ball((0, 0, 2.6), (2.6, 2.3, 2), m.main[1], mat='cloth'); c.ball((0, 0, 6), (4.6, 3.6, 2.2), m.edge[1], mat='cloth', group=2, k=.3); c.ball((0, 0, 7.9), (3.7, 2.8, 1.5), m.dark[1], cut=True); s.clay(c)
    s.lathe([(2.4, 3), (3, 3.6), (2.4, 4.2)], GOLD, 'gold'); [s.tube([(d * .5, -3, 3.6), (d * 2.2, -4, 2.2), (d * 2.8, -4.6, -.2)], [.45, .45, .3], GOLD, 'gold', 6, 3) for d in (-1, 1)]
    s.gem((0, -5.6, -4.8), 1.5, 4.2, '#fff2b0')

@shape
def plume(s, m):
    """燃えるように輝く羽根"""
    Q = np.array([(-6 + t * 11 + 2.2 * math.sin(t * 3), 0, -8 + t * 15.5) for t in np.linspace(0, 1, 15)]); s.tube(Q[::2], [.6, .55, .5, .45, .4, .3, .2, .1], '#fff2c8', 'bone', 8, 3); T = unit(np.gradient(Q, axis=0))
    for d in (-1, 1):
        for a, b, c, L in ((3, 9, m.dark[1], 5.8), (6, 13, m.main[1], 5.4), (10, 15, m.edge[1], 4.6)): i = np.arange(a, b); n = np.stack([T[i, 2], 0 * T[i, 0], -T[i, 0]], 1) * d; s.cards(Q[i] + V3(0, -.05 * a, 0), np.tile((0, -1., .1), (len(i), 1)), n * .8 + T[i] * .75, L, 1.35, c, 'leaf', fold=.15, shape='feather')
    for p in ((-7, -1, 4), (6.4, -1, -3), (-2.6, -1, 8.4)): s.gem(p, .7, 2.2, '#ffe9a0')

@shape
def dew(s, m):
    """葉に抱かれた、世界樹の大きな雫"""
    s.lathe([(0, -5.6), (3.4, -5), (5.3, -2.6), (5.2, .4), (3.6, 3.6), (1.6, 6.6), (0, 9)], m.main[1], 'gem'); s.lathe([(0, -3.6), (2.2, -3), (3, -1), (1.6, 1.6), (0, 3.2)], m.edge[1], 'glow', (.8, -3.6, -.6)); shine(s, -2.6, 1.6, 2.4, -4.4)
    s.cards(np.array([(0, -1.6, -7.4)] * 2 + [(0, 2.4, -7.4)] * 2), np.array([(.5, -1, .2), (-.5, -1, .2), (.2, -1, .2), (-.2, -1, .2)]), np.array([(-1, -.1, .42), (1, -.1, .42), (-.75, 0, .9), (.75, 0, .9)]), np.array([10, 10, 11, 11.]), 3.1, '#3fa860', 'leaf', fold=.35, tip=1.25); s.ball((0, -2.4, -7.2), 1.3, GOLD, 'gold', 12)

@shape
def flask(s, m, core='flame'):
    """投げる瓶。中に属性の力が入っている"""
    s.lathe([(0, -7), (3.4, -6.8), (6, -4.6), (6.6, -1.8), (5.6, 1), (3, 3), (2, 4), (2, 5.8)], m.main[1], 'gem'); s.lathe([(2, 5.4), (2.8, 5.9), (2.7, 6.7), (0, 6.8)], mix(m.main[1], '#ffffff', .55), 'gem'); s.lathe([(1.9, 6.4), (1.9, 8), (0, 8.1)], CORK, 'wood'); s.lathe([(2.2, 3.6), (2.8, 4.1), (2.2, 4.6)], ROPE, 'cloth')
    y = -6.4
    if core == 'flame': fire(s, 0, -2, y); s.tube([(0, 0, 8), (.8, 0, 9.4), (2.4, 0, 10)], [.35, .35, .3], ROPE, 'cloth', 6, 3); s.ball((2.7, 0, 10.2), 1.2, '#ffd24a', 'glow', 8)
    if core == 'ice':
        for a in (0, 60, 120): c, q = math.cos(math.radians(a + 90)) * 3.7, math.sin(math.radians(a + 90)) * 3.7; s.tube([(-c, y, -2 - q), (c, y, -2 + q)], .55, '#ffffff', 'glow', 6, 2); [s.ball((c * d, y - .2, -2 + q * d), .95, '#ffffff', 'glow', 8) for d in (-1, 1)]

@shape
def orb(s, m):
    """稲妻を閉じ込めた玉"""
    s.ball((0, 0, 0), 6.6, m.main[1], 'gem', 24); bolt(s, 0, 0, 1., -6.9, '#fff6a0'); s.lathe([(6.5, -.6), (7.4, 0), (6.5, .6)], GOLD, 'gold', up=(.35, .35, 1)); shine(s, -3, 3.4, 1.4, -5)
    for a in (20, 95, 170, 250, 315): c, q = math.cos(math.radians(a)), math.sin(math.radians(a)); s.gem((c * 7.8, -1, q * 7.8), .7, 2.4, '#e8dcff', (c, 0, q))
def fire(s, x, z, y):
    """炎の印。大小の炎を重ねる"""
    for dx, w, h, c, d in ((-1.7, 1.3, 3.4, '#ffb038', 0), (1.8, 1.2, 4.2, '#ffb038', 0), (0, 2.3, 6.6, '#ffd24a', .4), (.1, 1.2, 3.4, '#fffbe0', .8)): s.slab([(x + dx, y - d, z - 3), (x + dx + w, y - d, z - 1.9), (x + dx + w * .8, y - d, z - .4), (x + dx + w * .1, y - d, z - 3 + h), (x + dx - w * .8, y - d, z - .6), (x + dx - w, y - d, z - 1.9)], .35, c, 'glow', bevel=.05)
def bolt(s, x, z, k, y, col): s.slab([(x + p * k, y, z + q * k) for p, q in ((-.4, -4.6), (2.8, .8), (.6, .6), (1.6, 4.4), (-2.4, -.6), (-.2, -.4))], .4, col, 'glow', bevel=.1)

@shape
def jar(s, m, mark='flame'):
    """封をした壺。正面に属性の印がある"""
    s.lathe([(0, -7.4), (3.8, -7.4), (6.2, -4.4), (7.2, -.8), (6.4, 2.4), (4, 4), (3.6, 4.8), (4.6, 5.4), (4.4, 6.2), (0, 6.4)], m.main[1], 'bone'); s.lathe([(6.5, 1.9), (6.7, 2.4), (5.6, 3.3)], m.dark[1], 'bone'); s.lathe([(4.7, -6.5), (5.2, -5.9), (5.7, -5.2)], m.dark[1], 'bone')
    c = Clay(.3, .8); c.ball((0, 0, 6.8), (5, 4.8, 1.9), PAPER, mat='cloth'); c.ball((0, 0, 4.8), (5.6, 5.4, 1.2), PAPER, mat='cloth'); s.clay(c); s.lathe([(4.4, 4.7), (5.4, 5.2), (4.4, 5.7)], '#c83c34', 'cloth'); y = -7.3
    if mark == 'flame': fire(s, 0, -2, y)
    if mark == 'ice':
        for a in (0, 60, 120): c, q = math.cos(math.radians(a + 90)) * 3.6, math.sin(math.radians(a + 90)) * 3.6; s.tube([(-c, y, -1.6 - q), (c, y, -1.6 + q)], .6, '#e8faff', 'glow', 6, 2)
    if mark == 'volt': bolt(s, 0, -1.6, .85, y, '#fff29a')
    if mark == 'sun': s.ball((0, y + .4, -1.6), 1.8, '#fffbe0', 'glow', 12, (1, .4, 1)); [s.gem((math.cos(a) * 2.5, y, -1.6 + math.sin(a) * 2.5), .55, 1.9, '#fffbe0', (math.cos(a), 0, math.sin(a)), mat='glow') for a in np.linspace(0, 2 * math.pi, 8, endpoint=False)]
    if mark == 'moon': s.tube([(1.8, y, 1), (-1.2, y, .3), (-1.8, y, -1.8), (-.8, y, -3.8), (2, y, -4.2)], [.15, 1, 1.25, 1, .15], '#d8b0ff', 'glow', 8, 5); s.gem((1.9, y, -2.6), .6, 2, '#ffffff')

@shape
def pills(s, m, mark='up'):
    """薬包紙の上の丸薬"""
    s.slab([(-8.4, 0, -4), (0, -5, -8.4), (8.4, 0, -4), (0, 5, .4)], .3, PAPER, 'cloth', n=(0, -.66, .75), bevel=.06)
    for x, y, z, r in ((-3.4, 1, -1.8, 3), (3.4, 1, -1.8, 3), (0, -1.6, -3.4, 3.2), (0, 1.4, 2.2, 3.1)): s.ball((x, y, z), r, m.main[1], 'gem', 18); s.lathe([(r * .99, -.35), (r * 1.05, 0), (r * .99, .35)], GOLD, 'gold', (x, y, z), (.3, .5, 1)); s.ball((x - r * .4, y - r * .8, z + r * .45), .55, '#ffffff', 'glow', 8)
    z, y = 7.6, -1
    if mark == 'up': s.slab([(-1, y, 5.6), (1, y, 5.6), (1, y, 8.6), (-1, y, 8.6)], .4, m.edge[1], 'glow', bevel=.02); s.slab([(-3, y, 8), (3, y, 8), (0, y, 11.4)], .45, m.edge[1], 'glow', bevel=.02)
    if mark == 'shield': s.slab([(0, y, 5.6), (2.5, y, 7.6), (2.5, y, 10.8), (0, y, 11.4), (-2.5, y, 10.8), (-2.5, y, 7.6)], .5, m.edge[1], 'glow', bevel=.25)
    if mark == 'wing': [s.slab([(x - 1.6, y, 6.2), (x + 1.4, y, 8.6), (x - 1.6, y, 11), (x - .4, y, 8.6)], .4, m.edge[1], 'glow', bevel=.1) for x in (-1.5, 1.8)]

@shape
def bomb(s, m):
    """煙玉"""
    s.ball((0, 0, -1.4), 6.4, m.main[1], 'stone', 20); s.lathe([(6.3, -.9), (6.9, 0), (6.3, .9)], '#c83c34', 'cloth', (0, 0, -1.4), (.25, .1, 1)); s.lathe([(2.2, 4.4), (2, 5.8), (0, 5.9)], m.dark[1], 'metal'); s.tube([(0, 0, 5.6), (.6, 0, 7.2), (2.4, 0, 8)], .45, ROPE, 'cloth', 6, 3); s.ball((2.8, -.4, 8.2), 1., '#ffcf5a', 'glow', 8)
    for x, z, r in ((-6.8, -5.6, 2.6), (6.4, -5.8, 2.9), (-3.4, -7, 2.4), (2.6, -7.2, 2.6)): s.ball((x, -3.4, z), r, m.edge[1], 'cloth', 12)

@shape
def handbell(s, m):
    """帰路の鈴。赤い紐を付けた金の鈴"""
    s.lathe([(0, 4.6), (2, 4.4), (3.8, 2.8), (4.6, -.6), (5.4, -3.2), (7.4, -5.4), (7.2, -6.2), (0, -5.6)], GOLD, 'gold'); s.lathe([(4.75, -.8), (5.05, -.4), (4.7, 0)], '#b87820', 'gold'); s.lathe([(6.5, -4.7), (7.1, -4.8), (7.2, -5.3)], '#fff0b0', 'gold'); s.ball((0, -.6, -6.8), 1.7, '#c88828', 'gold', 12)
    s.tube([(-.2, 0, 4.6), (-2.2, 0, 6.6), (-1.4, 0, 8.8), (0, 0, 9.2), (1.4, 0, 8.8), (2.2, 0, 6.6), (.2, 0, 4.6)], .6, '#d0403c', 'cloth', 8, 4); [s.tube([(d * .4, -1.6, 4.8), (d * 2.8, -3.4, 4), (d * 4.4, -4.2, 1.6)], [.6, .55, .4], '#d0403c', 'cloth', 6, 3) for d in (-1, 1)]; shine(s, -1.8, 1.2, 2.6, -4.2)

TINT = dict(potion='#e0503e', potion2='#e8608c', potion3='#b850d0', potion4='#38b8e0', tonic='#3a8ad8', tonic2='#3c5ee0')
item('potion', vial, liquid(TINT['potion']), tilt=0, prof='round', level=.68, tag=True)
item('potion2', vial, liquid(TINT['potion2']), tilt=0, prof='wide', level=.74, band='#fff0d0')
item('potion3', vial, liquid(TINT['potion3']), tilt=0, prof='tall', level=.8, stop='gold', band='#ffd86a')
item('potion4', vial, liquid(TINT['potion4']), tilt=0, prof='cut', level=.9, stop='gem', star=True)
item('tonic', vial, liquid(TINT['tonic']), tilt=0, prof='drop', level=.7)
item('tonic2', vial, liquid(TINT['tonic2']), tilt=0, prof='drop', level=.86, stop='gem', star=True, band='#ffe08a')
item('balm', cone, Sub(('cloth', '#4fae74'), ('cloth', '#a8ecb8')), tilt=0, pitch=14)
item('balm2', censer, Sub(('gold', '#d8a848'), ('glow', '#fff0b0'), dark=('gold', '#8a6428')), tilt=0, pitch=8, top='leaf')
item('dewtea', tea, liquid('#58c8b0'), tilt=0, pitch=20)
item('antidote', bundle, Sub(('leaf', '#3f9a44'), ('leaf', '#7cd05c'), dark=('leaf', '#2c6e3c')), tilt=0)
item('purebell', lily, 'cloth', tilt=0)
item('salts', pouch, Sub(('cloth', '#8458c0'), ('cloth', '#b48ae8'), dark=('cloth', '#4a2c78')), tilt=0)
item('ashfeather', plume, Sub(('leaf', '#ff8a34'), ('leaf', '#ffd85c'), dark=('leaf', '#d8402c')), tilt=0)
item('worlddew', dew, liquid('#58d890'), tilt=0)
item('fireflask', flask, liquid('#e8542c'), tilt=14, core='flame'); item('iceflask', flask, liquid('#58a8e8'), tilt=14, core='ice'); item('voltflask', orb, liquid('#8a58e0'), tilt=0)
for k, c, q in (('fire', '#d0402c', 'flame'), ('ice', '#3a78c0', 'ice'), ('volt', '#6c44b8', 'volt'), ('light', '#e0a838', 'sun'), ('dark', '#443068', 'moon')): item(k + 'jar', jar, Sub(('bone', c), dark=('bone', mix(c, '#100820', .45))), tilt=0, pitch=6, mark=q)
item('mightpill', pills, liquid('#d8402c'), tilt=0, mark='up'); item('wardpill', pills, liquid('#3a68d0'), tilt=0, mark='shield'); item('hastepill', pills, liquid('#2ca068'), tilt=0, mark='wing')
item('smoke', bomb, Sub(('stone', '#6a7484'), ('cloth', '#d8dee8'), dark=('metal', '#3a4250')), tilt=0); item('bell', handbell, 'iron', tilt=0)
item('calmscent', censer, Sub(('metal', '#5a88b8'), ('glow', '#c8ecff'), dark=('metal', '#34547c')), tilt=0, pitch=8, top='moon'); item('lurescent', censer, Sub(('metal', '#a83c5c'), ('glow', '#ffa0b8'), dark=('metal', '#5c1c34')), tilt=0, pitch=8, top='eye'); item('goldscent', censer, Sub(('metal', '#4a3c78'), ('glow', '#ffe878'), dark=('gold', '#e0a838')), tilt=0, pitch=8, top='star')
