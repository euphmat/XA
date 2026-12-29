# 地下11〜15階　朽葉の根窟の敵（続き）
import math
import numpy as np
from kit3 import *
from clay import Clay, curve
from foe import foe
from parts import *
from parts_b import *
FALL = ('#8a3418', '#d0581c', '#f08c2c', '#ffc850')

@foe(70, foot=5, turn=-62, tilt=8, cx=-1)
def bat(s, p):
    """赤銅の蝙蝠。赤銅色の皮膜を持つ、大きな耳の蝙蝠"""
    X = -p.wind * 3 + p.hit * 6 - p.hurt * 3; z = 25 + p.b * 1.6 + p.wind * 1.5 - p.hit * 2; f = p.wave(.1) * 20 + p.wind * 26 - p.hit * 16; md, dk, lt, sk = '#8a4a34', '#4a2430', '#d89058', '#f0b088'; c = Clay(.34, 1.2)
    c.ball((X, 0, z), (6, 6.4, 7.4), md); c.ball((X + 1.6, 0, z + 1), (5.2, 5.4, 5.4), lt, k=.6); hd = V3(X + 4, 0, z + 10); c.ball(hd, (6, 6.6, 5.8), md); c.rod(hd + (3, 0, -1), hd + (7, 0, -1.8), 3, 2.1, lt, k=1.2); c.ball(hd + (8, 0, -.6), (1.4, 2, 1.5), '#c0605c', k=.4)
    c.box(hd + (6.6, 0, -3.6 - p.hit * .6), (2.4, 2.4, .7 + p.hit * 1.4 + p.hurt * .6), '#3a1020', r=.5, cut=True, k=.2)
    for y in (-1, 1): # 耳
        e = hd + V3(-1, y * 4.2, 3.6); t = hd + V3(-1.6 - p.wind * 3, y * 9.6, 15 - p.wind * 2); c.rod(e, t, 3.8, .7, md, k=.8, flat=((1, 0, .1), .5)); c.rod(e + (1.4, y * .4, .8), t * .8 + e * .2 + (1.2, 0, 0), 2.4, .4, sk, k=.1, flat=((1, 0, .1), .4))
        g = V3(X + 1 + p.hit * 3, y * 3, z - 9 + p.hit * 1.4); c.limb([(X, y * 3, z - 5), g], [2, 1.1], dk); spikes(s, [g] * 3, [(.7, d * .6, -1) for d in (-1, 0, 1)], 2.6, .7, '#ffe8c0')
    k = s.clay(c); fur(s, k, 70, lambda v, n: (v[:, 2] < z + 7) * (v[:, 2] > z - 6) * (n[:, 0] > -.3), (.1, 0, -1), 4, 1.5, lift=.3); fur(s, k, 36, lambda v, n: (np.abs(v[:, 2] - z - 6) < 2.4) * (n[:, 0] > -.4), (.3, 0, -.8), 4.6, 1.7, '#f0c890', lift=.6)
    for y in (-1, 1): batwing(s, (X - 2, y * 4.6, z + 2), y, 16 + f, 8 - p.hit * 14, 1.1, '#d8703c', '#5a2a34', '#9a3c30', r=1.1); eye(s, hd + (4.4, y * 3.5, 1.3), 2, '#ffe04a', '#3a1020', side=y * .5, size=.5)
    spikes(s, [hd + (6.8, y * 1.4, -2.2) for y in (-1, 1)], (.05, 0, -1), 3, .7, '#fff8e8'); s.mark('head', hd); s.mark('mouth', hd + (8, 0, -3))

@foe(66, foot=9, cx=2, turn=-40, tilt=12)
def mole(s, p):
    """岩掘りの土竜。背に岩を負い、巨大な爪で岩盤を掘る土竜"""
    B = p.b * .6; X = -3 - p.wind * 3 + p.hit * 4 - p.hurt * 3; ln = p.hit * 9 - p.wind * 10; md, dk, lt, sk = '#5c4a5c', '#38303f', '#8c7484', '#f0a08c'; c = Clay(.38, 2); M = lambda *q: c_at(X, 4, ln, q)
    c.push((X, 0, 4), ry=ln); c.ball((-3, 0, 9), (12.6, 11.4, 11), md); c.ball((2.4, 0, 18 + B), (10.4, 10, 9.6), md); c.ball((6, 0, 9), (7.4, 8, 8.4), lt, k=1); c.pop()
    hd = M(9, 0, 24 + B); c.ball(hd, (7.4, 7, 6.6), md); c.rod(hd + (3, 0, -.6), hd + (11, 0, -1.6 + p.hit), 4.4, 2.3, lt, k=1.6); nz = hd + V3(12.6, 0, -1.4 + p.hit); c.ball(nz, (1.8, 2.2, 2), sk, k=.4); c.box(hd + (8.6, 0, -4.4), (3, 2, .6 + p.hit * 1.2), '#4a1c2c', r=.4, cut=True, k=.2)
    for y in (-1, 1):
        c.ball((X + 3, y * 7.4, 2.6), (5.4, 3.8, 2.6), sk, k=.8); up = (p.wind * 11 - p.hit * 5) if y < 0 else p.wind * 5 - p.hit * 2; e = p.hit * 7 if y < 0 else p.hit * 3; el = M(7 + e * .4, y * 13, 14 + up * .4); hn = M(14 + e, y * 13, 12 + up + p.hit * 6); c.limb([M(2, y * 8, 18), el, hn], [5, 4.4, 4.2], [md, dk]); c.ball(hn, (4.6, 3, 4.6), sk, k=.6)
        a = math.radians(-20 + p.wind * 60 * (y < 0) - p.hit * 22); D = V3(math.cos(a), -y * .06, math.sin(a)); U = V3(-math.sin(a), 0, math.cos(a)); spikes(s, [hn + D * 3 + U * t * 1.9 for t in (-1.7, -.6, .6, 1.7)], [D + U * t * .16 for t in (-1.7, -.6, .6, 1.7)], (9, 11, 11, 9), 1.7, '#f4e0b8', bend=.22)
    k = s.clay(c, tint=lambda v, n, q: np.where(same(q, md), shade(v, 4, 36, ('#3c3442', '#544458', '#6c586c'), .1, .2), q)); fur(s, k, 90, lambda v, n: (v[:, 0] < X + 6) * (v[:, 2] > 5) * (np.abs(n[:, 1]) > .2), (-.6, 0, -1), 4.6, 1.6, lift=.24); fur(s, k, 20, lambda v, n: (v[:, 0] > hd[0] - 3) * (v[:, 2] > hd[2] + 3), (-1, 0, .3), 3.6, 1.4, lift=.4)
    rocks(s, [(*M(-8, -3, 25), 5.4), (*M(-12.6, 2, 18), 5.6), (*M(-3.4, 4, 29), 3.8), (*M(-13, -6, 12), 4.2), (*M(-3.4, -6, 27), 3)], ('#a08c78', '#c4ac8c', '#7c6a64')); s.gem(M(-9, -5, 28), 1.6, 7, '#ffb43a', (-.4, -.4, 1)); s.gem(M(-6, -6.4, 27), 1.2, 5, '#ffd06a', (.1, -.6, 1))
    for i in range(10): a = 2 * math.pi * i / 10 + .3; s.tube([nz + (.6, 0, 0), nz + V3(1.4, math.cos(a) * 2.6, math.sin(a) * 2.6)], [.8, .55], '#ff8c90', 'skin', 6, 2) # 星形の鼻
    for y in (-1, 1): eye(s, hd + (4, y * 5, 2.4), 1.15, '#2a1a28', '#ffffff', side=y, look=(1, 0, .8), size=.4)
    R = np.random.RandomState(4) # 足元の土
    for i in range(12): a = i / 12 * 2 * math.pi; s.ball((X + math.cos(a) * 15 + 1, math.sin(a) * 13, .6), R.uniform(1.4, 2.8), ('#7a5440', '#94684c')[i % 2], 'stone', 8, (1.2, 1.2, .7))
    s.mark('head', hd); s.mark('mouth', hd + (11, 0, -4))

def stinger(s, Q, R_, cols, tip, plate, sz=1.):
    """節の並ぶ尾。Q は節の位置、R_ は太さ。先端に毒針を付ける"""
    for i, (q, r) in enumerate(zip(Q, R_)): s.ball(q, r, cols[i % len(cols)], 'shell', 14, (1.08, 1.05, .98)); d = unit(Q[min(i + 1, len(Q) - 1)] - Q[max(i - 1, 0)]); n = unit(np.cross((0, 1, 0), d)); s.ball(q + n * r * .5, r * .74, plate, 'shell', 10, (1, .9, .8))
    s.ball(Q[-1], R_[-1] * 1.36, tip[0], 'shell', 14); return Q[-1]
def pincer(c, h, d, u, L, r, col, dark, op, mat='shell', g=0):
    """鋏。h は付け根、d は伸びる向き、u は開く向き、op は開き（0〜1）"""
    h = np.asarray(h, float); d, u = unit(d), unit(u); c.ball(h + d * r * .7, (r * 1.3, r, r * 1.1), col, mat=mat, group=g)
    for sg, L_ in ((1, 1.), (-1, .84)): a = h + d * r * 1.2 + u * sg * r * .5; b = a + d * L * .5 * L_ + u * sg * (r * .5 + op * L * .34); e = a + d * L * L_ + u * sg * (op * L * .24 - .1 * r); c.limb([a, b, e], [r * .78, r * .62, r * .1], [col, dark], mat=mat, group=g + (sg < 0), k=.3)

@foe(72, foot=9, turn=-40, tilt=20, cx=4)
def scorpion(s, p):
    """紅葉の蠍。紅葉の色の甲殻と、葉の形の節を持つ蠍"""
    B = p.b * .6; X = -4 - p.wind * 3 + p.hit * 4 - p.hurt * 3; z = 10 + B - p.wind * .8; rd, dk, lt, bl = '#d84a24', '#8a2430', '#ff9a3c', '#5a2434'; c = Clay(.36, .5)
    for i, (x, r) in enumerate(((-11, 6), (-6.6, 7.4), (-1.6, 8.2), (3.4, 8))): c.ball((X + x, 0, z), (4, r, r * .66), rd if i % 2 else lt, mat='shell', group=i)
    c.ball((X + 9.6, 0, z + 1), (7.4, 7.6, 5.8), rd, mat='shell', group=4)
    for y in (-1, 1): # 鋏
        op = .5 + p.wind * .5 - p.hit * .5; e = p.hit * 5 - p.wind * 2; el = V3(X + 14 + e * .4, y * 15, z + 5 + p.wind * 3); h = V3(X + 19 + e, y * 14.4, z + 3 + p.wind * 5); c.limb([(X + 10, y * 6, z), el, h], [2.6, 2.6, 2.4], dk, mat='shell', group=5); pincer(c, h, (1, -y * .34, .10), (.1, y * .5, 1), 9.4, 4, rd, lt, op, g=6 + 2 * (y > 0))
        for i, (x, a) in enumerate(((5, 8), (1, 2), (-4, -5), (-9, -12))): w = p.wave(i * .3 + (y > 0) * .5) * .6; ft = V3(X * .4 + x + a, y * 18, .6); kn = V3(X + x + a * .5, y * 13, z + 5 + w); s.tube([(X + x, y * 6, z - 1), kn], [1.7, 1.5], '#a83028', 'shell', 8, 3); s.tube([kn, ft * .55 + kn * .45 + (0, y * 1.4, 0), ft], [1.5, 1.1, .3], bl, 'shell', 8, 3)
    s.clay(c); q = p.hit; w = p.wave(.15)
    T = curve([(X - 13, 0, z + 1), (X - 20, 0, z + 6), (X - 21 + p.wind * -2 + q * 3, 0, z + 17), (X - 14 + q * 9 - p.wind * 4 + w * .4, 0, z + 26 + w * .4 - q * 1), (X - 5 + q * 16 - p.wind * 7 + w, 0, z + 28 + w * .5 - q * 6 + p.wind * 2)], 1, 8)[0]; L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(T, axis=0), axis=1))]); T = np.array([[np.interp(L[-1] * j / 8, L, T[:, a]) for a in range(3)] for j in range(9)]); tp = stinger(s, T, np.linspace(4.1, 3.1, 9), (rd, '#e86a2c'), ('#c02838',), lt)
    d = unit(V3(.9, 0, -.5 - q * .2)); s.tube([tp + d * 2, tp + d * 6 + (0, 0, .6), tp + d * 9.4 - (0, 0, 2.6)], [2.8, 1.6, .1], ['#c02838', '#ff4a50', '#ffe0a0'], 'horn', 8, 4)
    for i in (1, 3, 5): s.cards(np.array([T[i]] * 2), np.array([(-.2, -1, .3)] * 2), np.array([(-1, -.3, .7), (-.6, .3, 1)]), 7, 2.5, np.array([rgb('#ffb43c'), rgb('#f07c28')]), 'leaf') # 葉の形の棘
    for x, y in ((-10, -2.4), (-5, 2.4), (-1, -3), (3, 2)): s.cards(np.array([(X + x, y, z + 5)] * 3), np.array([(-.2, 0, 1)] * 3), np.array([(-1, d, .5) for d in (-.8, 0, .8)]), 5, 1.8, np.array([rgb(q) for q in ('#f07c28', '#ffc850', '#f07c28')]), 'leaf')
    for y in (-1, 1): eye(s, (X + 13.6, y * 3.6, z + 5), 1.8, '#ffe46a', '#3a1020', side=y * .7, size=.45); s.tube([(X + 15, y * 2, z + .4), (X + 18.4, y * 2.4, z - .8), (X + 18.8 + p.hit, y * .8, z - 2.8)], [1.6, 1.2, .2], '#ffd890', 'bone', 7, 3)
    s.mark('head', (X + 11, 0, z + 3)); s.mark('mouth', (X + 18, 0, z - 1))

@foe(64, foot=8, turn=-34, tilt=14)
def salamander(s, p):
    """熾火の山椒魚。炭のような体の奥に、熾火が燃える山椒魚"""
    B = p.b * .5; X = -2 - p.wind * 3 + p.hit * 4 - p.hurt * 3; z = 9.6 + B - p.wind * 1; md, dk, em, bl = '#4c3844', '#2c222e', '#ff7a24', '#f0a048'; c = Clay(.36, 1.8)
    c.ball((X - 3, 0, z), (13, 8.6, 7), md); c.ball((X - 1, 0, z - 3), (12, 7.4, 4.4), bl, k=.5); hd = V3(X + 14 + p.hit * 1.6, 0, z + 2.6 + p.hit * 1.6 + B * .6); u = math.radians(4 + p.hit * 28 + p.hurt * 6); c.rod((X + 4, 0, z), hd, 7.6, 7, md)
    H = lambda x, y, h: hd + V3(x * math.cos(u) - h * math.sin(u), y, x * math.sin(u) + h * math.cos(u)); c.ball(H(1.6, 0, 1), (8.4, 9, 5.4), md); j = -math.radians(6 + p.hit * 24 + p.hurt * 8); J = lambda x, y, h: hd + V3(x * math.cos(j) - h * math.sin(j), y, x * math.sin(j) + h * math.cos(j) - 2.4)
    c.ball(J(2, 0, -1), (7.8, 8.4, 2.8), bl, k=.3); c.ball(J(3, 0, 1.2), (6.8, 7.4, 1.4), '#c02c3c', k=.1)
    w = p.wave(.1) * 3; T = c.limb([(X - 13, 0, z), (X - 20, w * .4, z - 1), (X - 26, w, z + 2), (X - 28, w * 1.4, z + 10)], [6, 4.6, 3.2, .7], md)
    for y in (-1, 1):
        for x, a in ((X + 6, 1), (X - 10, -1)): st = p.hit * 3 * (a > 0) * (y < 0); f = V3(x + 3 + st, y * 13, 1.5); c.limb([(x, y * 6.4, z - 1.6), (x + a, y * 11.6, z - 1), f], [4.2, 3.2, 2.3], [md, dk]); [c.rod(f, f + (3 - abs(t) * .6, t * 2.2, -.4), 1.3, .8, dk, k=.4) for t in (-1, 0, 1)]
    def coal(v, n, q): r = shade(v, z - 6, z + 9, (dk, md, '#5c4450'), .14, .25, 6); g = fbm3(v * .20, 8, 2); r = np.where((np.abs(g - .5) < .028)[:, None], np.array(rgb('#ff8a2c')), r); r = np.where((np.abs(g - .5) < .010)[:, None], np.array(rgb('#ffe07a')), r); return np.where(same(q, md), r, q)
    k = s.clay(c, tint=coal); R = np.random.RandomState(9)
    for i, x in enumerate(np.linspace(-17, 6, 7)): h = 6 + 4.4 * math.sin(i / 6 * math.pi) + p.wind * 2 + p.hit * 2; flame(s, (X + x, 0, z + 6.4 * math.sqrt(max(.05, 1 - ((x + 3) / 14.6) ** 2)) - .6), h * .92, 2, ('#e8401c', '#ff9a2c', '#ffe88a'), p.t * 2 + i * .27, -.2) # 背の炎
    for y in (-1, 1): # 炎の鰓
        for i, (a, L) in enumerate(((1.05, 9), (.5, 10.4), (-.1, 8.4))): a += .5 * (y > 0); d = V3(-.7 + .5 * (y > 0) * (1 - i), y * (1.1 - a * .3), a + .2 + p.wave(i * .2) * .08); o = H(-3.4, y * 7.6, 1.8 + a * 1.4); s.tube([o, o + unit(d) * L * .5, o + unit(d) * L + (0, 0, 1)], [1.7, 1.3, .2], ['#c02c28', '#ff6a2c', '#ffd05a'], 'fire', 8, 4)
        eye(s, H(5.4, y * 6.6, 4), 1.7, '#ffe46a', '#3a1420', side=y * .8, size=.42); s.ball(H(9.6, y * 1.6, 1.6), .5, dk, 'dark', 6)
    if p.wind: s.ball(J(6.4, 0, 2.6), 2.4, '#fff0a0', 'glow', 10)
    s.mark('head', H(3, 0, 2)); s.mark('mouth', H(10, 0, -1))

@foe(68, foot=7, turn=-34, tilt=12, cx=0)
def centipede(s, p):
    """朽葉百足。枯葉に似た節の甲を連ね、鎌首をもたげる大百足"""
    X = -p.wind * 4 + p.hit * 5 - p.hurt * 3; w = lambda a: math.sin(2 * math.pi * (p.t + a)); rd, dk, lt, lg = '#a8482c', '#4a2430', '#e88a3c', '#ffc04a'; up = p.wind * 3 - p.hit * 9
    P = [(X * .2 - 27, 6, 4), (X * .2 - 22, -2, 4), (X * .2 - 14, -8, 4), (X * .2 - 4, -7, 4), (X * .3 + 3, 0, 5), (X * .5 + 0, 5, 12), (X * .7 - 3 + w(.1) * .5, 3, 22 + up * .4), (X + 2 + w(.2) * .6 + p.hit * 4, 0, 32 + up), (X + 10 + p.hit * 6, -1, 36 + up + w(.3) * .5)]
    Q = curve(P, 1., 8)[0]; L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]); n = 19; C = np.array([[np.interp(L[-1] * i / (n - 1), L, Q[:, a]) for a in range(3)] for i in range(n)]); T = unit(np.gradient(C, axis=0)); up0 = np.array([(-.75 if c[2] > 9 else 0, 0, 1.) for c in C])
    for i in range(n):
        t = T[i]; sd = unit(np.cross(up0[i], t)); u = unit(np.cross(t, sd)); r = (2.6 + 2.2 * math.sin(min(1, (i + 2) / 8) * math.pi / 2)) * (1 if i < n - 2 else .92); c = C[i]; M = np.stack([t, sd, u], 1); A = np.linspace(-1, 1, 7) # 節ごとの甲
        c1, c2 = (rd, lt) if i % 2 else ('#c05c30', '#ffb04a'); V = []; 
        for a, wd, h in ((-.62, .86, .0), (.0, 1.08, .34), (.62, .8, .16)): V += [c + M @ V3(a * r * .92, b * r * 1.18 * wd, (1 - b * b) * r * .72 + h - .3 * abs(b) ** 3 * r) for b in A]
        F = np.array([(j * 7 + e, j * 7 + e + 1, j * 7 + e + 8, j * 7 + e + 7) for j in range(2) for e in range(6)]); s.add(np.array(V), F, np.tile(np.array([rgb(c2 if e in (0, 6) else c1 if e != 3 else mix(c1, c2, .5)) for e in range(7)]), (3, 1)), 'shell'); s.ball(c - u * .4, r * .8, dk, 'shell', 12, (1, 1, .8))
        if 0 < i < n - 1:
            for y in (-1, 1): ph = w(i * .17 + (y > 0) * .5) * 1.4; o = c + sd * y * r * .9 - u * .6; k = o + sd * y * 4 + u * 1.6 + t * ph * .5; e = o + sd * y * 7.2 - u * 3.4 + t * ph; e[2] = max(e[2], .4); s.tube([o, k, e], [1.15, .95, .15], [lg, '#e8842c'], 'horn', 6, 3)
        if i % 3 == 1 and i < n - 3: s.cards(np.array([c + u * r * .6]), np.array([sd * -.4 + u]), np.array([-t + u * .7]), 5.4, 1.9, FALL[1 + i % 3], 'leaf')
    hd = C[-1] + T[-1] * 1.6; f = unit(V3(1, -.05, -.25 - p.hit * .1)); sd = V3(0, 1, 0); u = unit(np.cross(f, sd)); s.ball(hd, 5, '#d85a2c', 'shell', 16, (1.05, 1, .74)); e = p.wind * .5 - p.hit * .35 + w(.4) * .08
    for y in (-1, 1): s.tube([hd + f * 2 + sd * y * 3, hd + f * 6 + sd * y * (5.4 + e * 4), hd + f * 9.4 + sd * y * (1.6 + e * 6) - u * 1.4], [1.9, 1.5, .1], [dk, '#ffd890', '#fff4d0'], 'horn', 8, 4); s.tube([hd + f * 3 + sd * y * 2 + u * 2, hd + f * 8 + sd * y * 6 + u * (8 + w(.2 + y * .1)), hd + f * 5 + sd * y * 11 + u * (14 + w(.3) * 1.4)], [.9, .7, .2], [lt, lg], 'horn', 6, 5); eye(s, hd + f * 2 + sd * y * 4 + u * 1.5, 1.8, '#ffe86a', '#3a1020', side=y * 1., size=.45)
    q = C[0] - T[0] * 1.4; [s.tube([q, q - T[0] * 4 + V3(0, y * 2, 1.4), q - T[0] * 8 + V3(0, y * 3.4, 1)], [1.2, .9, .15], lg, 'horn', 6, 3) for y in (-1, 1)]
    s.mark('head', hd); s.mark('mouth', hd + f * 7)

@foe(108, foot=24, turn=-40, tilt=28, cx=5)
def antlion(s, p):
    """流砂の蟻地獄。渦巻く流砂の底から、大顎を突き出す巨大な蟻地獄"""
    B = p.b * .8; X = -3 - p.wind * 6 + p.hit * 6 - p.hurt * 5; z = 19 + B - p.wind * 3 + p.hit * 3; sd, sl, sk = '#c8965c', '#e8c48a', '#96683c'; md, dk, lt = '#8a5a44', '#4a2c30', '#c8905c'
    A = np.linspace(0, 2 * math.pi, 61); R = [(0, 1.4), (12, 1.6), (17, 3.2), (21, 6.4), (25, 7.4), (29, 5), (34, 1.6), (38, .1)]; Q = curve(np.array(R, float), 1., 4)[0]; V, C = [], [] # 流砂の擂り鉢
    for r, h in Q: ph = A * 5 - r * .34 + 2 * math.pi * p.t; V.append(np.stack([np.cos(A) * r * 1.02 + 1, np.sin(A) * r * .80 + 1, np.maximum(.05, h + .9 * np.sin(ph) * min(1, r / 14))], 1)); C.append(np.where((np.sin(ph) > .35)[:, None], np.array(rgb(sl)), np.where((np.sin(ph) < -.5)[:, None], np.array(rgb(sk)), np.array(rgb(sd)))))
    F = np.array([(j * 61 + i, j * 61 + i + 1, (j + 1) * 61 + i + 1, (j + 1) * 61 + i) for j in range(len(Q) - 1) for i in range(60)]); s.add(np.concatenate(V), F, np.concatenate(C), 'stone')
    c = Clay(.5, 1.4)
    for i, (x, r, h) in enumerate(((-16, 11, 3), (-9, 13, 6), (-1, 12.4, 8))): c.ball((X + x, 0, z + h - 6), (7, r, r * .8), md if i % 2 else lt, mat='shell', group=i)
    hd = V3(X + 13 + p.hit * 3, 0, z + 7 + p.hit * 1.4); c.rod((X + 4, 0, z + 2), hd, 7.4, 7, dk, mat='shell', group=3); c.ball(hd, (9.6, 9.8, 6.4), md, mat='shell', group=4); c.ball(hd + (2.6, 0, 2), (6.4, 6, 5), lt, mat='shell', group=4, k=1)
    op = .5 + p.wind * .55 - p.hit * .38 + p.b * .04
    for y in (-1, 1): # 大顎
        G = lambda a, b, h: hd + V3(a, y * b, h); c.limb([G(6, 5.4, -1), G(13, 12 + op * 9, 3), G(24, 13 + op * 11, 6), G(34, 5 + op * 9, 7), G(38, -1 + op * 7, 6)], [4.4, 4, 3.2, 1.9, .3], [dk, '#a8683c', '#f0d8a0'], mat='horn', group=6 + (y > 0), sub=5)
        for a, b, h, L in ((17, 10.4 + op * 10, 4, 7), (25.4, 9.4 + op * 11, 6, 7.4)): c.rod(G(a, b, h), G(a + 4, b - L, h + .6), 1.9, .2, '#f0d8a0', mat='horn', group=6 + (y > 0), k=.5)
        st = p.hit * 4; c.limb([(X + 4, y * 9, z), (X + 10 + st, y * 19, z + 8), (X + 16 + st, y * 22, 6)], [3.4, 2.8, 1.2], [md, dk], mat='shell', group=8); c.limb([(X - 5, y * 10, z), (X - 5, y * 21, z + 9), (X - 2, y * 25, 6)], [3.4, 2.8, 1.2], [md, dk], mat='shell', group=9)
    k = s.clay(c, tint=lambda v, n, q: q * np.where(noise3(v * .3, 5) > .62, .84, 1.)[:, None]); fur(s, k, 70, lambda v, n: (v[:, 0] < X + 8) * (n[:, 2] > .1) * (v[:, 2] > z), (-1, 0, .3), 6, 1.6, '#6a4038', lift=.5)
    P = [(X + x, yy, z + h) for x, h in ((-14, 5), (-7, 9.6), (0, 11.4)) for yy in (-5, 0, 5)]; spikes(s, P, (-.6, 0, 1), 7, 2, '#ffb84a', 'horn')
    for y in (-1, 1): eye(s, hd + (5, y * 6.6, 4), 2.4, '#ff5a2c', '#3a1020', side=y * .8, size=.42); s.ball(hd + (7.6, y * 4.4, 4.4), 1.1, '#ffb04a', 'eye', 8); s.tube([hd + (6, y * 3, 5), hd + (11, y * 6, 13 + B), hd + (17, y * 9, 15 + B)], [1.1, .8, .25], lt, 'horn', 6, 4)
    Rn = np.random.RandomState(5) # 舞う砂と枯葉
    for i in range(16): a = i / 16 * 2 * math.pi + p.t * 2 * math.pi / 8; r = 24 + 8 * Rn.rand(); h = 7 + 5 * Rn.rand() + p.hit * 5 * Rn.rand() + p.wind * 3; s.ball((math.cos(a) * r, math.sin(a) * r * .9, h), Rn.uniform(.8, 1.5), sl if i % 2 else sd, 'stone', 8)
    s.cards(np.array([(26, -12, 7.6), (-20, -20, 7), (8, -26, 6)]), np.tile((.2, -.4, 1.), (3, 1)), np.array([(1, .3, .2), (-1, .5, .1), (.6, -1, 0)]), 7, 2.6, np.array([rgb(q) for q in FALL[1:]]), 'leaf')
    s.mark('head', hd); s.mark('mouth', hd + (14, 0, 0))

@foe(112, foot=10, turn=-58, tilt=8)
def vampbat(s, p):
    """紅翼の夜王。貴族の襟飾りを持つ、深紅の翼の吸血蝙蝠の王"""
    X = -p.wind * 5 + p.hit * 9 - p.hurt * 5; z = 40 + p.b * 2.4 + p.wind * 3 - p.hit * 3; f = p.wave(.1) * 14 + p.wind * 24 - p.hit * 16; md, dk, lt, sk, gd = '#5a2c4c', '#2a1830', '#8c4a68', '#e8908c', '#e8b03c'; c = Clay(.5, 2)
    c.limb([(X, 0, z + 5), (X - 1, 0, z - 4), (X + 1, 0, z - 13)], [10, 9, 5], md); c.ball((X + 4, 0, z + 2), (7.4, 8.4, 9), lt, k=1); hd = V3(X + 7, 0, z + 17); c.ball(hd, (8.4, 8.6, 8), md); c.rod(hd + (4, 0, -2), hd + (11, 0, -3), 4.4, 3, lt, k=1.6); c.ball(hd + (12.4, 0, -1.4), (1.9, 2.8, 2.2), '#a03c50', k=.5)
    c.box(hd + (9.8, 0, -5.8 - p.hit), (3.6, 3.8, 1 + p.hit * 2.2 + p.hurt), '#2a0818', r=.7, cut=True, k=.3)
    for y in (-1, 1):
        e = hd + V3(-2, y * 5.6, 4.6); t = hd + V3(-3 - p.wind * 5, y * 15, 21 - p.wind * 3); c.rod(e, t, 5.2, .6, md, k=1, flat=((1, 0, .1), .5)); c.rod(e + (2, y * .6, 1), t * .8 + e * .2 + (1.8, 0, 0), 3.3, .4, sk, k=.1, flat=((1, 0, .1), .4))
        g = V3(X + 3 + p.hit * 6, y * 5, z - 19 + p.hit * 3); c.limb([(X, y * 4.4, z - 9), g], [3.6, 1.9], dk); spikes(s, [g] * 3, [(.8, d * .6, -1) for d in (-1, 0, 1)], 5, 1.2, '#ffe8c0', bend=.2)
    k = s.clay(c); fur(s, k, 90, lambda v, n: (v[:, 2] < z + 6) * (v[:, 2] > z - 12) * (n[:, 0] > -.3), (.1, 0, -1), 6.4, 2.1, lift=.3)
    for y in (-1, 1): batwing(s, (X - 4, y * 7, z + 7), y, 14 + f, 8 - p.hit * 14, 1.86, '#c8243c', '#3a1834', '#6c1834', res=.8, r=1.9, spots=((12.4, 3.6, 2.9, '#ffb84a'), (12.4, 3.6, 1.6, '#6c1834'))); eye(s, hd + (6, y * 4.6, 2), 2.4, '#ffe04a', '#8c0c20', side=y * .5, size=.5)
    for i, a in enumerate(np.linspace(-1.9, 1.9, 9)): d = V3(-.35 * abs(a) + .1, math.sin(a), .55 + .45 * abs(math.sin(a))); b = V3(X + 1 + 6.4 * math.cos(a), 7.6 * math.sin(a), z + 9.6); s.cards(np.array([b]), np.array([(math.cos(a), math.sin(a), .2)]), np.array([V3(math.cos(a) * .9, math.sin(a), -.5)]), 9.4, 2.9, '#ffe8d8' if i % 2 == 0 else '#e8c4bc', 'cloth', droop=.12) # 襟飾り
    s.gem(V3(X + 11, 0, z + 5), 2.4, 5.4, '#ff3c5c', (.9, 0, .4)); s.tube([V3(X + 9 + 1.4 * abs(math.cos(a)), 3 * math.sin(a), z + 5 + 3 * math.cos(a)) for a in np.linspace(0, 2 * math.pi, 11)], [.8] * 11, gd, 'gold', 6, 2)
    for i, a in enumerate(np.linspace(-1.5, 1.5, 5)): b = hd + V3(1.4 + 3 * math.cos(a), 6.4 * math.sin(a), 7 - .5 * abs(a)); s.tube([b, b + V3(.4, math.sin(a) * 1.6, 7.4 - abs(i - 2) * 1.2)], [1.7, .2], gd, 'gold', 6, 3) # 冠
    s.tube([hd + V3(1.4 + 3.4 * math.cos(a), 6.8 * math.sin(a), 7.2 - .4 * abs(a)) for a in np.linspace(-1.7, 1.7, 9)], [1.2] * 9, gd, 'gold', 6, 2)
    spikes(s, [hd + (10, y * 2.2, -4) for y in (-1, 1)], (.05, 0, -1), 5.6, 1.1, '#fff8e8'); s.mark('head', hd); s.mark('mouth', hd + (12, 0, -5))

@foe(112, foot=14, turn=-38, tilt=20, cx=3)
def scorpking(s, p):
    """琥珀鎧の大蠍。琥珀の結晶を鎧としてまとう、巨大な蠍"""
    B = p.b * .9; X = -6 - p.wind * 5 + p.hit * 6 - p.hurt * 4; z = 17 + B - p.wind * 1.4; am, al, dk, bl, rd = '#e8901c', '#ffd05a', '#6a3428', '#3c2430', '#a83c24'; c = Clay(.55, .8)
    for i, (x, r) in enumerate(((-19, 9.4), (-12, 12), (-4, 13.4), (4.6, 13))): c.ball((X + x, 0, z), (6.4, r, r * .68), dk if i % 2 else '#84402c', mat='shell', group=i)
    c.ball((X + 14, 0, z + 1.4), (11, 12, 9), '#84402c', mat='shell', group=4)
    for y in (-1, 1):
        op = .5 + p.wind * .5 - p.hit * .5; e = p.hit * 8 - p.wind * 3; el = V3(X + 22 + e * .4, y * 24, z + 9 + p.wind * 4); h = V3(X + 26 + e, y * 25, z + (5 if y > 0 else -3) + p.wind * 8); c.limb([(X + 15, y * 10, z), el, h], [4.2, 4.4, 4], dk, mat='shell', group=5); pincer(c, h, (1, -y * .34, .10), (.1, y * .5, 1), 15.6, 7, am, al, op, 'gem', g=6 + 2 * (y > 0))
        for i, (x, a) in enumerate(((8, 13), (1, 3), (-7, -8), (-15, -19))): w = p.wave(i * .3 + (y > 0) * .5) * .9; ft = V3(X * .4 + x + a, y * 30, 1); kn = V3(X + x + a * .5, y * 22, z + 9 + w); s.tube([(X + x, y * 10, z - 1), kn], [2.8, 2.5], rd, 'shell', 9, 3); s.tube([kn, ft * .55 + kn * .45 + (0, y * 2, 0), ft], [2.5, 1.8, .4], bl, 'shell', 9, 3); s.gem(kn + V3(0, 0, .6), 2, 5.4, al, (0, y * .5, 1))
    s.clay(c); q = p.hit; w = p.wave(.15)
    T = curve([(X - 23, 0, z + 2), (X - 33, 0, z + 10), (X - 34 - p.wind * 3 + q * 5, 0, z + 28), (X - 22 + q * 14 - p.wind * 6 + w * .6, 0, z + 43 + w * .6 - q * 2), (X - 7 + q * 24 - p.wind * 11 + w * 1.4, 0, z + 45 + w * .8 - q * 10 + p.wind * 3)], 1, 8)[0]; L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(T, axis=0), axis=1))]); T = np.array([[np.interp(L[-1] * j / 8, L, T[:, a]) for a in range(3)] for j in range(9)]); tp = stinger(s, T, np.linspace(6.6, 5, 9), (dk, rd), ('#ffb42c',), am)
    d = unit(V3(.9, 0, -.5 - q * .2)); s.tube([tp + d * 3, tp + d * 10 + (0, 0, 1), tp + d * 16 - (0, 0, 4.6)], [4.4, 2.6, .1], ['#e8901c', '#ffc84a', '#fff4c0'], 'gem', 9, 4)
    for i in range(1, 8): t = unit(T[i + 1] - T[i - 1]); n = unit(np.cross((0, 1, 0), t)) * -1; n = -n if np.dot(n, T[i] - V3(X - 12, 0, z + 20)) < 0 else n; s.gem(T[i] + n * 3.4, 2.7, 7.4, al if i % 2 else am, n)
    R = np.random.RandomState(2) # 背の琥珀
    for x, y, r, h in ((-17, 0, 3.6, 12), (-10, -5, 4, 13), (-9, 5, 4, 14), (-2, 0, 5.2, 18), (3, -7, 4, 12), (5, 6, 4.4, 14), (10, 0, 4, 11)): s.gem((X + x, y, z + 5), r, h, (am, al)[R.randint(2)], (-.45 + R.uniform(-.1, .1), y * .06, 1))
    for y in (-1, 1): eye(s, (X + 19.4, y * 6, z + 8.4), 3.1, '#ff4a2c', '#3a0818', side=y * .7, size=.45); s.ball((X + 23.4, y * 3, z + 7), 1.3, '#ff8a4a', 'eye', 8); s.tube([(X + 22, y * 3, z), (X + 28, y * 4, z - 2), (X + 28.4 + p.hit, y * 1, z - 5.4)], [2.6, 2, .3], '#ffe0a0', 'bone', 8, 3)
    s.mark('head', (X + 17, 0, z + 4)); s.mark('mouth', (X + 27, 0, z - 2))

@foe(108, foot=12, turn=-40, tilt=14, cx=1)
def rootworm(s, p):
    """根喰いの巨蟲。根と土を割って現れ、輪に並ぶ牙で丸呑みにする巨蟲"""
    B = p.b; X = -p.wind * 7 + p.hit * 9 - p.hurt * 5; wv = p.wave(.2) * 1.4; md, dk, lt, pk, rt = '#c08a6c', '#7c4a4c', '#ecc49c', '#d8506c', '#6e4a34'
    P = [(-17, 0, 9), (-19 + X * .3, 0, 19), (-15 + X * .6 + wv * .4, 0, 32 + p.wind * 3), (-3 + X * .9 + wv * .8, 0, 45 + B * .6 + p.wind * 5 - p.hit * 5), (11 + X + wv, 0, 46 + B + p.wind * 5 - p.hit * 12), (20 + X + wv + p.hit * 3, 0, 42 + B + p.wind * 7 - p.hit * 16)]
    Q = curve(P, 1., 9)[0]; L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]); n = 13; C = np.array([[np.interp(L[-1] * i / (n - 1), L, Q[:, a]) for a in range(3)] for i in range(n)]); T = unit(np.gradient(C, axis=0))
    for i in range(n - 1): r = 11.4 + 2.4 * math.sin(i / (n - 1) * 3.6) + .4 * p.wave(-i * .12); s.ball(C[i], r, md if i % 2 else '#a8705c', 'skin', 24, (1, 1, 1)); u = unit(np.cross(T[i], (0, 1, 0))); s.ball(C[i] - u * r * -.10 + T[i] * .4, r * .985, lt if i % 2 else '#dcae88', 'skin', 20, (.9, .72, 1)) if False else None
    f = T[-1]; sd = V3(0, 1, 0); u = unit(np.cross(f, sd)); c0 = C[-1]; op = 1 + p.wind * .16 + p.hit * .24 + p.b * .03; A = np.linspace(0, 2 * math.pi, 33); V, C_ = [], []
    for a, r, q in ((-9, 11.6, md), (-3, 13.4, lt), (3, 14.6 * op, md), (6, 14 * op, lt), (6.4, 12 * op, pk), (2, 10.4 * op, pk), (-4, 7, '#8a2444'), (-9, 3, '#4a1028'), (-10, 0, '#2a0818')): V.append(c0 + f * a + np.cos(A)[:, None] * sd * r + np.sin(A)[:, None] * u * r); C_.append(np.tile(rgb(q), (33, 1)))
    F = np.array([(j * 33 + i, j * 33 + i + 1, (j + 1) * 33 + i + 1, (j + 1) * 33 + i) for j in range(8) for i in range(32)]); s.add(np.concatenate(V), F, np.concatenate(C_), 'skin')
    for a0, r, L_, w, m, nn in ((5.6, 12 * op, 8, 1.7, .55, 13), (1.6, 10 * op, 6, 1.4, .35, 10)): # 輪に並ぶ牙
        for i in range(nn): a = 2 * math.pi * i / nn + a0; d = sd * math.cos(a) + u * math.sin(a); spikes(s, [c0 + f * a0 + d * r], [-d + f * m], L_, w, '#fff4d8')
    for i in range(6): a = 2 * math.pi * i / 6 + .3; d = sd * math.cos(a) + u * math.sin(a); w = p.wave(i * .17) * 1.4; o = c0 + f * 2 + d * 13.4 * op; s.tube([o, o + d * 6 + f * 3, o + d * (10 + w) + f * 9], [2.6, 1.9, .3], [dk, '#d87c6c', '#ffc0a0'], 'skin', 8, 4) # 触手
    for i in (2, 4, 6, 8, 10): t = T[i]; b = unit(np.cross(t, sd)); b = -b if np.dot(b, C[i] - V3(6, 0, 24)) < 0 else b; spikes(s, [C[i] + b * 11 + sd * y * 6 for y in (-1, 0, 1)], [b - t * .4 + sd * y * .4 for y in (-1, 0, 1)], 6.4, 2, dk, 'horn'); [s.ball(C[i] + sd * y * 11.4 + unit(-b) * 4, 1.7, '#ffb83c', 'glow', 10) for y in (-1, 1)]
    R = np.random.RandomState(3) # 根と土
    for i in range(9): a = i / 9 * 2 * math.pi + .4; r = 25 + 5 * R.rand(); b = V3(-17, 0, 0); s.tube([b + V3(math.cos(a) * 11, math.sin(a) * 10, 9 + 6 * R.rand()), b + V3(math.cos(a) * 17, math.sin(a) * 16, 7), b + V3(math.cos(a) * r, math.sin(a) * r * .9, .6)], [2.8, 2.3, .8], [rt, '#94684a'], 'wood', 8, 4)
    rocks(s, [(-17 + math.cos(a) * 15, math.sin(a) * 14, 1.4, 3.4 + 2 * R.rand()) for a in np.linspace(.2, 6, 10)], ('#7a5444', '#94705a', '#5e4038'))
    s.cards(np.array([(-2, -14, 6), (-30, -8, 7), (4, -8, 3)]), np.tile((.1, -.5, 1.), (3, 1)), np.array([(1, -.3, .4), (-1, 0, .5), (1, -.6, .1)]), 8, 2.8, np.array([rgb(q) for q in FALL[1:]]), 'leaf')
    if p.hit: [s.ball(c0 + f * (12 + i * 2.4) + V3(0, (i % 3 - 1) * 3, -i * 1.2), 1.8 - i * .2, '#c8f04a', 'slime', 10) for i in range(4)]
    s.mark('head', c0); s.mark('mouth', c0 + f * 7)

def spiderleg(s, a, k, f, r, cols):
    """女郎蜘蛛の脚。付け根 a、膝 k、足先 f。縞の色を cols で指定する"""
    a, k, f = V3(*a), V3(*k), V3(*f); s.tube([a, a * .5 + k * .5 + (0, 0, 1), k], [r * 1.1, r * 1.05, r], [cols[0], cols[1], cols[0]], 'shell', 9, 4); s.ball(k, r * 1.16, cols[2], 'shell', 10); s.tube([k, k * .55 + f * .45 + unit(k - a) * (1.6, 1.6, 0), f], [r * .95, r * .7, r * .12], [cols[0], cols[1], cols[0]], 'shell', 9, 5)

@foe(156, foot=20, turn=-34, tilt=14, cx=-1, colors=64)
def arachne(s, p):
    """朽葉の織姫。金色の糸を紡ぐ、紅葉の衣の織姫と、女郎蜘蛛の体"""
    B = p.b * .9; X = 2 - p.wind * 6 + p.hit * 8 - p.hurt * 6; z = 30 + B - p.wind * 2; bk, dk, yl, rd, gd, sk, hr = '#4a2c40', '#2c1a2c', '#f4c43c', '#d8402c', '#e8b03c', '#ffdcbc', '#5c2034'
    c = Clay(.75, 3); ab = V3(X - 31, 0, z + 14 + B * .6 + p.wind * 3); c.push(ab, ry=16); c.ball((0, 0, 0), (25, 18, 18.4), bk, mat='shell'); c.ball((-21, 0, -5), (6, 6, 5), rd, mat='shell'); c.pop(); c.ball((X, 0, z), (15, 12, 9.6), bk, mat='shell', group=1); c.ball((X - 8, 0, z + 3), (7, 6, 6), dk, mat='shell', group=1)
    def band(v, n, q): # 腹の縞模様
        d = (v - ab) @ np.array([math.cos(.28), 0, -math.sin(.28)]); h = v[:, 2] - ab[2] + d * -.28; on = same(q, bk)[:, 0] & (v[:, 0] < X - 11); w = np.abs((d + 1.6 * np.sin(v[:, 1] * .4) + 40) % 11 - 5.5); q = np.where((on & (w < 2.1) & (h > -9))[:, None], np.array(rgb(yl)), q); q = np.where((on & (h < -9))[:, None], np.array(rgb(rd)), q); return np.where((on & (np.abs(v[:, 1]) < 3.4) & (h > 10) & (w >= 2.1))[:, None], np.array(rgb('#8a4a50')), q)
    s.clay(c, tint=band)
    for y in (-1, 1): # 八本の脚
        for i, (x, fx, ky, fy, kz) in enumerate(((9, 34, 24, 36, 27), (3, 15, 32, 46, 31), (-5, -14, 32, 46, 31), (-11, -40, 26, 38, 29))):
            w = p.wave(i * .3 + (y > 0) * .5) * 1.4; up = (p.wind * 22 - p.hit * 4) * (i == 0) * (1 if y < 0 else .7); e = p.hit * 14 * (i == 0); spiderleg(s, (X + x, y * 9, z + 1), (X + (x + fx) * .56 + e * .4, y * ky, z + kz - 14 + w + up * .7), (X * .4 + fx + e, y * fy, 1 + up), 3, (dk, yl, rd))
        s.tube([(X + 12, y * 5, z - 2), (X + 20, y * 7, z - 5), (X + 21 + p.hit * 3, y * 3, z - 12)], [4, 3.2, .3], [bk, rd, '#ffe8c0'], 'shell', 9, 4); eye(s, (X + 13.6, y * 5, z + 4), 2, '#ff5a3c', '#3a0818', side=y * .6, size=.4); s.ball((X + 12, y * 8.6, z + 4.4), 1.4, '#ff8a4a', 'eye', 8)
    # 上半身
    W = V3(X + 6, 0, z + 5); first = count(s); ln = p.hit * 10 - p.wind * 9 + p.hurt * -7; M = lambda *q: c_at(W[0], W[2], ln, q); kd, kl = '#e0502c', '#8a2438'; c = Clay(.5, 1.6)
    c.push(W, ry=ln); c.limb([(0, 0, 0), (0, 0, 7), (.6, 0, 14), (1, 0, 20)], [6, 4.5, 5.2, 5], kd); c.ball((1.4, 0, 17.6), (5, 7.8, 4.8), kd, k=1.2); [c.ball((4.4, y * 3, 16.4), (3.4, 3.3, 3.3), kd, k=1) for y in (-1, 1)]; c.rod((1, 0, 21), (1.4, 0, 26), 2.3, 2.1, sk, mat='face', group=1); c.ball((2.8, 0, 21), (2.8, 5, 2.2), sk, mat='face', group=1); c.pop()
    dn = p.hit * 9; hands = []
    for y in (-1, 1):
        sh = M(1.4, y * 7.6, 19.6); up = p.wind * 9; el = sh + V3(3.6 + dn * .6 + p.wind * 4, y * 7, -7 + up * .7); hn = el + V3(9 + dn * .7, y * -.4, 4 + p.b * .8 + up * .6 - p.hit * 2); hands.append(hn); c.limb([sh, el, hn], [2.8, 2.2, 1.7], kd if y > 0 else kd, group=3); c.limb([el * .5 + hn * .5, hn], [1.9, 1.7], sk, mat='face', group=4); c.ball(hn, (2.4, 1.9, 2), sk, mat='face', group=4, k=.6)
    s.clay(c)
    for y, hn in zip((-1, 1), hands): # 紅葉の柄の長い袖
        o = hn * .62 + M(1.4, y * 7.6, 19.6) * .38; L = 15; w = p.wave(.2 + y * .1) * 1.6; panel(s, [(-5, 3), (3, 4), (6, 1), (7, -L), (3, -L - 2.4), (-4, -L + 1), (-6, -7)], plane(o, (1, y * .10, .05), (w * .03 - .16, y * .14, 1)), paintby(kd, (lambda u, v: v < -L + 3.4 + np.sin(u * 1.1) * .7, kl), (lambda u, v: v < -L + 5.2 + np.sin(u * 1.1) * .7, gd), (lambda u, v: np.hypot((u + 1) % 7 - 3.5, (v + 3) % 7 - 3.5) < 1.5, '#ffc04a')), 'cloth', res=.5)
    gown(s, [(17, -9), (14, -3), (10, 3), (6.4, 7.4), (5.4, 10)], 9, '#c83c2c', c=W, ry=.96, amp=.16, ph=p.t * 2 * math.pi, tint=lambda A, t, b: np.where((t < .2)[:, None], np.array(rgb(gd)), np.where((np.sin(A * 9) < -.3)[:, None], np.array(rgb(kl)), b)))
    s.tube([M(.2 + 5.2 * math.cos(a), 5.4 * math.sin(a), 9) for a in np.linspace(0, 2 * math.pi, 17)], [1.8] * 17, gd, 'gold', 7, 2); s.gem(M(6, 0, 9), 2.2, 4.6, '#ff4a3c', (1, 0, .1)); s.tube([M(1.4 + 4 * math.cos(a), 6 * math.sin(a), 22 - 1.8 * math.cos(a)) for a in np.linspace(0, 2 * math.pi, 17)], [.9] * 17, gd, 'gold', 6, 2)
    H = turned(M(2.4, 0, 32.4 + B * .3), -22, 1.02, p.hit * 6 - 2); face(s, H, sk, '#e8501c', open_=p.hit * .9); locks(s, H, ('#4a1630', '#7c2438', '#b8443c'), back=34, side=13, sway=p.t, spread=7)
    [s.ball(H(6.5, y * 1.5, 3.9), .62, '#ff5a3c', 'eye', 8) for y in (-1, 1)]
    for i, (a, L) in enumerate(((-1.25, 8), (-.62, 11), (0, 13), (.62, 11), (1.25, 8))): o = H(1, 6.4 * math.sin(a), 6 + 2 * math.cos(a)); d = unit(H(0, math.sin(a) * .8, 1) - H(.12, 0, 0)); s.cards(np.array([o]), np.array([H(1, 0, .1) - H(0, 0, 0)]), np.array([d]), L, 2.9, FALL[(1, 2, 3, 2, 1)[i]], 'leaf'); s.tube([o, o + d * L * .5], [.7, .3], gd, 'gold', 5, 2) # 紅葉の冠
    s.tube([H(1.2 + 5.8 * math.cos(a), 7.6 * math.sin(a), 6.6 - .8 * math.cos(a)) for a in np.linspace(-1.9, 1.9, 11)], [1] * 11, gd, 'gold', 6, 2); s.gem(H(7.4, 0, 6), 1.4, 3, '#ff4a3c', H(1, 0, .2) - H(0, 0, 0))
    a, b = hands; n = 5 # 手の間に張った金色の糸
    for i in range(n): t = i / (n - 1); dz = 9 + p.wind * 7 + p.hit * 3; s.tube([a, (a + b) / 2 + V3(5 + p.hit * 9, 0, (t - .5) * 2 * dz), b], [.34, .42, .34], '#ffe07a', 'glow', 5, 5)
    s.tube([(a + b) / 2 + V3(5 + p.hit * 9, 0, -9 - p.wind * 7 - p.hit * 3), (a + b) / 2 + V3(5 + p.hit * 9, 0, 9 + p.wind * 7 + p.hit * 3)], [.4, .4], '#ffe07a', 'glow', 5, 2)
    Z = zoom(s, first, W, 1.36); o = ab + V3(-20, 0, -7); s.tube([o, o + V3(-9, 0, 9), o + V3(-8, 0, 26), Z(hands[0]) * .5 + o * .5 + V3(-6, 0, 34), Z(hands[0])], [.6, .5, .45, .4, .3], '#ffe07a', 'glow', 5, 6)
    R = np.random.RandomState(7)
    for i, (x, y, h) in enumerate(((-56, -12, 58), (-44, 8, 74), (34, -14, 78), (44, 6, 60), (-20, -20, 88))): t = (p.t + i * .2) % 1; s.cards(np.array([(x + 3 * math.sin(2 * math.pi * t), y, h - 4 * math.sin(2 * math.pi * (p.t + i * .3)))]), np.array([(.2, -1., .4)]), np.array([(math.cos(i * 2.), 0, math.sin(i * 2.))]), 7, 2.6, FALL[i % 4], 'leaf') # 舞う枯葉
    s.mark('head', Z(H(0, 0, 0))); s.mark('mouth', (X + 20, 0, z - 4))
