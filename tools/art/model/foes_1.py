# 地下1〜5階　翠の回廊の敵
import math
import numpy as np
from kit3 import *
from clay import Clay
from foe import foe
from parts import *

def fern(s, o, a, L, w=0., col='#5f9a3a', n=4):
    """羊歯の株。a は傾き、L は葉の長さ"""
    o = V3(*o)
    for j in range(n):
        b = a + (j - (n - 1) / 2) * .62 + w * .05; q = np.linspace(0, 1, 9)[:, None]; tip = V3(math.sin(b) * L, -1.5, math.cos(b) * L * .8); Q = o + tip * q + V3(0, 0, -1) * (q ** 2.4) * L * .42 * abs(math.sin(b)); T = unit(np.gradient(Q, axis=0)); s.tube(Q[::2], [.28, .24, .18, .12, .06], mix(col, '#1f3a20', .3), 'leaf', 5, 2)
        for d in (-1, 1): N = np.tile((0, -1, .35), (9, 1)).astype(float); D = unit(np.cross(T, N) * d + T * .7); s.cards(Q, N, D, L * .30 * (1.1 - q[:, 0]) + .4, .55 * (1.15 - q[:, 0]) + .12, mix(col, '#c8e070', .12 + .16 * (j % 3)))

@foe(54, foot=7)
def wolf(s, p):
    """苔狼。背に苔と羊歯を載せた、灰緑の狼"""
    c = Clay(.32, 1.6); B = p.b * .4; dk, md, lt, wh = '#33454c', '#5f7f7c', '#9bb4ac', '#dfe6d4'
    X = -1.5 - p.wind * 2.5 + p.hit * 1.5 - p.hurt * 2; low = p.wind * 4; hz = 21.5 + B - low + p.hit * 1.5; pz = 20 + B * .6 - p.wind * .5 # 胸と腰の高さ
    c.ball((X + 5.5, 0, hz), (6.4, 5, 6.4), md); c.ball((X - 1.5, 0, hz + .4), (6.5, 4.2, 5), md); c.ball((-9 + X * .7, 0, pz), (5.2, 4.4, 5.2), md)
    nk = V3(X + 9, 0, hz + 3.4); hd = V3(X + 14 + p.hit * 1.5, 0, hz + 7 + B * .4 - p.wind * 3.4 + p.hurt * 2); jaw = .10 + p.hit * .8 + p.hurt * .5
    c.rod(nk - (4, 0, 1.6), hd - (1.8, 0, .4), 5, 3.8, md); c.ball(hd, (4.2, 4, 3.6), md)
    c.rod(hd + (2, 0, -.4), hd + (9.4, 0, -1.7 + jaw), 2.3, 1.25, lt, k=1.4); c.ball(hd + (10.2, 0, -.9 + jaw), (.95, 1, .8), '#1c1a26', k=.3) # 鼻先
    u = jaw * .75 + .32; q = V3(7.2 * math.cos(u), 0, -7.2 * math.sin(u)); c.rod(hd + (1.2, 0, -2), hd + (1.2, 0, -1.2) + q, 1.7, .8, lt, k=.5); c.rod(hd + (3, 0, -2), hd + (1.2, 0, -.9) + q, .8, .5, '#a83a4c', k=.1)
    for y in (-1, 1):
        c.rod(hd + (-1.2, y * 2.3, 2), hd + (-2.6 - p.wind * 3, y * 3.4, 10.2 - p.wind * 2.5), 2.1, .3, md, k=.6, flat=((1, 0, .3), .55)); c.rod(hd + (.6, y * 2.6, 2.1), hd + (4, y * 1.9, .9), .8, .5, dk, k=.4) # 耳と眉
        f = X + 7 + y * 1.6; st = p.hit * 5 * (1 if y < 0 else .3); c.limb([(f - .6, y * 3.8, hz - 2), (f - 1.6 + st * .4, y * 4.2, hz - 9 + low * .5), (f - .4 + st, y * 4.2, 2.2)], [3.3, 1.9, 1.35], [md, dk]); c.ball((f + .9 + st, y * 4.2, 1.2), (2.5, 1.9, 1.3), dk) # 前脚
        r = -10 + X * .5 - y * 1.8; c.limb([(r, y * 3.4, pz - .5), (r + 2.6, y * 4.2, pz - 7.4), (r - 2.6, y * 4.2, 7.4), (r - 1, y * 4.2, 2)], [4.3, 2.4, 1.3, 1.3], [md, dk]); c.ball((r + .4, y * 4.2, 1.2), (2.5, 1.9, 1.3), dk) # 後脚
    w = p.wave(.1) * 2.4; c.limb([(-13 + X * .7, 0, pz + 1.6), (-17.6, w * .3, pz + 3.4), (-21, w * .8, pz + 8), (-20.4, w * 1.4, pz + 14)], [1.4, 2, 2.3, .6], [md, lt])
    def coat(v, n, q): d = shade(v, 7, 27, ('#2b3a44', '#44605f', '#5f807c', '#7fa39a'), .1); m = np.abs(q - np.array(rgb(md))).sum(1) < .05; return np.where(m[:, None], d, q)
    k = s.clay(c, tint=coat)
    fur(s, k, 210, lambda v, n: (v[:, 2] > 14) * (v[:, 0] < X + 6) * (abs(n[:, 1]) > .2) * (v[:, 0] > -14), (-1, 0, -.55), 4.6, 1.35)
    fur(s, k, 70, lambda v, n: (v[:, 0] > X + 5) * (v[:, 0] < X + 11.5) * (v[:, 2] > hz + 2) * (v[:, 2] < hz + 8.6), (-1, 0, -.5), 4.6, 1.5, lift=.4) # 首のたてがみ
    fur(s, k, 34, lambda v, n: (v[:, 0] > X + 7) * (v[:, 0] < X + 14) * (v[:, 2] < hz + 4) * (v[:, 2] > hz - 3) * (n[:, 0] > .2), (-.5, 0, -1), 4.6, 1.5, wh, lift=.25) # 胸の白い毛
    fur(s, k, 26, lambda v, n: v[:, 0] < -15.5, (-.5, 0, .9), 4.4, 1.4, lift=.3)
    fur(s, k, 16, lambda v, n: (v[:, 0] > X + 10.5) * (v[:, 0] < X + 14) * (v[:, 2] > hz + 4) * (abs(n[:, 1]) > .5), (-1, 0, -.6), 3.6, 1.3, lt, lift=.3) # 頬の毛
    moss(s, k, 200, lambda v, n: (n[:, 2] > .45) * (v[:, 0] < X + 6) * (v[:, 0] > -13) * (v[:, 2] > 15) * (fbm3(v * .3, 4) > .42), L=2.3, w=1.05)
    for x, y, a, q in ((-8, -1.4, -.8, '#5f9a3a'), (-2.4, -2, -.1, '#76ae40'), (3, -.6, .4, '#5f9a3a')): fern(s, (x + X * .8, y, hz + 4), a, 8, p.wave(.2 + x * .05), q)
    for y in (-1, 1): eye(s, hd + (2.9, y * 2.6, .9), 1.05, side=y)
    spikes(s, [hd + (x, y * (2.1 - x * .13), -1.3 + jaw * .8) for x in (5, 7, 9) for y in (-1, 1)], (.1, 0, -1), 1.9, .5, '#fff8e8')
    s.mark('head', hd + (2, 0, 0))

@foe(52, foot=11, turn=-34, tilt=24)
def beetle(s, p):
    """翡翠甲虫。金の縁取りがある、翡翠色の甲虫"""
    B = p.b * .5; X = -p.wind * 4 + p.hit * 4 - p.hurt * 3; tl = p.wind * 14 - p.hit * 16; dk, md, lt, gd = '#0f4a44', '#1c8a6a', '#58d09a', '#d8a840'; z = 11.5 + B
    c = Clay(.32, .5); c.push((X, 0, z), ry=tl)
    c.ball((-4, 0, -1.6), (11.6, 8.8, 4.4), '#2a2438', mat='shell') # 腹
    for y in (-1, 1): c.push((0, 0, 0), rx=y * (-6 - p.wind * 10)); c.ball((-5, y * .7, 1.6), (13, 9.2, 10.2), md, mat='shell', group=1 + (y > 0)); c.box((8, 0, 0), (6, 20, 20), md, r=.2, cut=True, group=1 + (y > 0)); c.box((0, 0, -14), (30, 20, 12.6), md, r=.2, cut=True, group=1 + (y > 0)); c.box((0, -y * 20.15, 0), (30, 20, 30), gd, r=.2, cut=True, group=1 + (y > 0)); c.pop() # 上翅
    c.ball((7, 0, 1), (6.4, 7.8, 7), '#167058', mat='shell', group=3); c.ball((13.4, 0, -.6), (4.6, 4.8, 4), '#123f42', mat='shell', group=4) # 胸と頭
    c.limb([(14.5, 0, 1.4), (18.8, 0, 4.4), (21, 0, 10), (19, 0, 16.4)], [2.4, 1.8, 1.4, .9], gd, mat='horn', group=5) # 角
    for y in (-1, 1): c.rod((19.1, 0, 15.6), (17, y * 3.4, 19.4), 1.1, .3, '#f4d880', mat='horn', group=5, k=.4); c.limb([(10, 0, 6.4), (13, y * .8, 9.4), (15.6, y * .6, 9.8)], [1.6, 1.1, .3], gd, mat='horn', group=6)
    c.pop(); M = lambda q: c_at(X, z, tl, q)
    def lines(v, n, q): # 上翅の筋
        e = np.abs(q - np.array(rgb(md))).sum(1) < .05; r = np.abs(v[:, 1]) / np.sqrt(np.maximum(1 - ((v[:, 0] - X + 5) / 13.2) ** 2, .05)); return np.where((e & (np.abs((r - 1.2) % 2.7 - 1.35) < .34))[:, None], np.array(rgb('#126250')), q)
    s.clay(c, tint=lines)
    for y in (-1, 1): # 背の模様と目
        for x, yy, zz, r in ((-10, 3.8, 9.7, 1.5), (-4.4, 4.6, 10.4, 1.9), (1.6, 4, 9.9, 1.3)): s.ball(M((x, y * yy * 1.05, zz)), r, '#a8f0b0', 'gem', 10, (1.3, 1, .55))
        eye(s, M((15.8, y * 3.7, .6)), 1.25, '#ffb43a', side=y)
        for i, (x, a) in enumerate(((9, 7), (1, 1), (-8, -6))):
            w = p.wave(i * .3 + (y > 0) * .5) * .5; f = V3(X * .3 + x + a + p.hit * 2, y * 13.6, .8); h = M((x, y * 5.6, -3)); m = V3((h[0] + f[0]) / 2 + a * .1, y * 11.8, 9 + w); s.tube([h, m], [1.5, 1.15], '#2a2438', 'shell', 8, 3); s.tube([m, V3(f[0] - a * .1, y * 13.2, 4), f], [1.3, .95, .5], '#3c3450', 'shell', 8, 3)
    s.mark('head', M((14, 0, 0))); s.mark('mouth', M((20, 0, 12)))

def c_at(X, z, ry, q):
    """胴の傾きに合わせた位置"""
    a = math.radians(ry); q = V3(*q); return V3(X + q[0] * math.cos(a) + q[2] * math.sin(a), q[1], z - q[0] * math.sin(a) + q[2] * math.cos(a))

@foe(52, foot=4, turn=-58, tilt=6)
def mask(s, p):
    """苔むした石面。苔の髪と蔦の髭を持つ、宙に浮く石の顔"""
    X = -p.wind * 3 + p.hit * 4 - p.hurt * 3; z = 24 + p.b * 1.1; st, dk, lt = '#8a9288', '#5c665f', '#b0b6a4'; c = Clay(.34, 1.2)
    c.push((X, 0, z), ry=-p.wind * 10 + p.hit * 12)
    c.ball((-1, 0, 1), (6.4, 10.6, 12.8), st, mat='stone'); [c.box((4, y * 4.6, 6.2), (2.6, 5, 1.8), lt, r=1.2, rx=y * 14, mat='stone', k=.6) for y in (-1, 1)]; c.box((4.6, 0, 0), (2.6, 1.8, 5), lt, r=1.1, mat='stone', k=.8) # 眉と鼻
    c.ball((4, 0, -8.4), (3.2, 6, 3.4), st, mat='stone')
    for y in (-1, 1): c.box((4.4, y * 7.4, -3), (2, 2, 3.4), dk, r=1, mat='stone', k=1); c.ball((5.6, y * 4.9, 1.9), (3.2, 3, 2.3), '#26302e', cut=True, k=.3); c.box((-2, y * 11, -1), (2.4, 1.6, 5), dk, r=.8, mat='stone', group=1)
    c.box((7, 0, -6.6), (2.4, 4.4, 1.05 + p.hit * 1.4), '#26302e', r=.5, cut=True, k=.3); c.pop()
    c.rod((X + 7, 3, z + 13), (X + 5.6, 5.6, z + 5), .5, .35, '#3a4440', cut=True); c.rod((X + 6.6, -7, z - 3), (X + 5.5, -4.4, z - 10), .5, .3, '#3a4440', cut=True) # ひび
    k = s.clay(c, tint=lambda v, n, q: q * np.where(noise3(v * .28, 5) > .60, .86, 1.)[:, None])
    moss(s, k, 230, lambda v, n: (v[:, 2] > z + 6.5) * (n[:, 2] + .5 * (v[:, 0] < X + 1) > .15) + .35 * (v[:, 2] < z - 9) * (n[:, 0] > -.4), L=3, w=1.4)
    for j, (y, L) in enumerate(((-6.4, 8), (-3, 11), (.6, 9), (3.8, 12), (7, 7))): w = p.wave(j * .23) * 1.1; vine(s, [(X + 3, y, z - 9), (X + 3 + w * .3, y * 1.05, z - 12 - L * .3), (X + 3 + w, y * 1.1, z - 11 - L)], [.8, .65, .3], leaf='#86b848', n=5, L=2.4, w=1.1, seed=j)
    s.cards(np.array([(X - 1, 0, z + 13.5)] * 2), np.array([(1., -.5, .4), (1., .5, .4)]), np.array([(.1, -.9, 1.), (.1, .8, 1.2)]), 7, 2.7, '#a8d85c', 'leaf') # 頭の双葉
    for y in (-1, 1): s.ball(c_at(X, z, 0, (5.2, y * 4.9, 1.7)), 1.35 - p.hurt * .7, '#8cffd0', 'eye', 10); s.ball(c_at(X, z, 0, (6.2, y * 4.7, 1.6)), .6, '#ffffff', 'eye', 8)
    s.mark('head', (X + 5, 0, z + 1))

@foe(72, foot=5, turn=-60, tilt=6)
def guardian(s, p):
    """古の仮面。金の冠と角を持つ、巨大な石の仮面"""
    X = -p.wind * 5 + p.hit * 6 - p.hurt * 4; z = 33 + p.b * 1.5; st, dk, lt, gd = '#77827c', '#4c5854', '#a4ac9c', '#dca83c'; c = Clay(.42, 1.4); a = -p.wind * 10 + p.hit * 12
    c.push((X, 0, z), ry=a)
    c.ball((-2, 0, 2), (9, 16.6, 18.6), st, mat='stone'); c.box((-1, 0, -10), (7, 11.6, 9), st, r=3, mat='stone', k=2)
    c.box((6.4, 0, 0), (3.4, 2.4, 7.4), lt, r=1.4, mat='stone', k=1)
    for y in (-1, 1):
        c.box((5.6, y * 7.4, 8.4), (3.6, 7.4, 2.3), lt, r=1.4, rx=y * 12, mat='stone', k=.6); c.ball((7.6, y * 7.5, 2.7), (4.4, 4.7, 3.1), '#1c2628', cut=True, k=.3); c.box((5.8, y * 11.4, -5), (2.8, 3, 5), dk, r=1.2, mat='stone', k=1.2); c.box((-3, y * 17.4, 0), (4, 2.4, 9), dk, r=1.2, mat='stone', group=1); c.ring((-1, y * 18.6, -10.6), 3, .85, gd, ry=0, rx=90, mat='gold', group=2)
        c.limb([(-2, y * 13, 13), (-3, y * 20.6, 17), (-2, y * 24.6, 24.6), (0, y * 21.8, 31)], [3.8, 3.1, 2, .3], [gd, '#fff0a8'], mat='gold', group=3) # 角
        c.rod((9.4, y * 5, -3), (8.8, y * 7.4, -14), .8, .5, '#2a3634', cut=True)
    c.box((9, 0, -10.8 - p.hit), (4, 7.4, 2.3 + p.hit * 2), '#1c2628', r=.7, cut=True, k=.3); c.box((6, 0, 14.6), (3.4, 11, 2.7), gd, r=.8, mat='gold', group=4); c.ball((8.4, 0, 14.6), (2.4, 3.2, 3.2), '#4ff0dc', mat='gem', group=5) # 口、冠、額の宝玉
    for y, h in ((-7.6, 6), (0, 11), (7.6, 6)): c.rod((5.6, y, 15), (3.4, y, 17 + h), 2.7, .4, gd, mat='gold', group=4, k=.3)
    c.pop(); M = lambda q: c_at(X, z, a, q)
    k = s.clay(c, tint=lambda v, n, q: q * np.where((noise3(v * .2, 5) > .60) & (q[:, 2] > .3), .86, 1.)[:, None])
    for y in (-5.4, -2.7, 0, 2.7, 5.4): s.slab([M((8 - abs(y) * .1, y - 1.1, -8.2)), M((8 - abs(y) * .1, y + 1.1, -8.2)), M((8.4 - abs(y) * .1, y + .5, -11.4)), M((8.4 - abs(y) * .1, y - .5, -11.4))], .5, '#d8d4b8', 'bone', n=(1, 0, 0))
    moss(s, k, 170, lambda v, n: (v[:, 2] > z + 14) * (n[:, 2] > .2) * (v[:, 0] < X + 2) + .5 * (v[:, 2] < z - 13) * (n[:, 0] > -.4) * (n[:, 2] < .4), L=3.6, w=1.6)
    for j, (y, L) in enumerate(((-9, 9), (-5, 13), (-1, 10), (3, 14), (7, 11), (10.4, 7))): w = p.wave(j * .23) * 1.5; vine(s, [(X + 4, y, z - 17), (X + 4 + w * .3, y * 1.05, z - 20 - L * .3), (X + 4 + w, y * 1.1, z - 17.5 - L)], [1.05, .85, .35], leaf='#86b848', n=7, L=3, w=1.3, seed=j)
    for y in (-1, 1): s.ball(M((7, y * 7.5, 2.4)), 2.1 - p.hurt, '#6ffff0', 'eye', 12); s.ball(M((8.6, y * 7.5, 2.4)), .9, '#ffffff', 'eye', 8)
    s.mark('head', M((8, 0, 2)))

@foe(60, foot=4, turn=-60, tilt=8)
def moth(s, p):
    """燐粉蝶。目玉の模様の翅を広げた、藤色の蛾"""
    X = -p.wind * 3 + p.hit * 5 - p.hurt * 3; z = 25 + p.b * 1.6; f = math.radians(6 + 24 * (p.wave(.15, 2) * .5 + .5) + p.wind * 18 - p.hit * 12); c = Clay(.32, .9)
    dk, md, lt, cr = '#3c3478', '#9a84d8', '#c9b6f4', '#fff0d0'
    spot = lambda a, b, r: (lambda u, v: np.hypot(u - a, v - b) < r)
    for y in (-1, 1):
        o = V3(X - 1.5, y * 2, z + 2); U = V3(-math.sin(f), y * math.cos(f), .10); up = [(0, 0), (3, 7), (10, 14.5), (18, 19), (21.5, 17), (20, 11), (15, 5), (8, .6)]; lo = [(0, 1), (9, .6), (14.6, -4), (15, -10), (11, -15), (6.6, -12), (2.4, -5)]
        edge = lambda u, v: (u * .8 + v * .55 > 20.4 + np.sin(v * 1.5) * .7); vein = lambda u, v: (np.abs(np.sin(np.arctan2(v + 1, u + .5) * 13)) < .13) & (np.hypot(u, v) > 5)
        panel(s, lo, plane(o + (-1.2, 0, 0), U, (-.10, 0, 1)), paintby(md, (lambda u, v: np.hypot(u, v) < 7, lt), (vein, '#7a64bc'), (lambda u, v: u * .55 - v * .85 > 14.6 + np.sin(u * 1.6) * .6, dk), (spot(9.4, -7.4, 3.6), dk), (spot(9.4, -7.4, 2.7), '#ff9ac8'), (spot(9, -7, 1.3), cr)), res=.36)
        panel(s, up, plane(o, U, (.06, 0, 1)), paintby(md, (lambda u, v: np.hypot(u, v) < 9, lt), (vein, '#7a64bc'), (edge, dk), (lambda u, v: edge(u - .2, v - .2) & (np.hypot((u * .7 - v * .7) % 3 - 1.5, 0) < .5), cr), (spot(12.6, 9.6, 4.3), dk), (spot(12.6, 9.6, 3.4), '#5fe0d8'), (spot(12.6, 9.6, 2.2), '#22407c'), (spot(12, 10.4, .9), '#ffffff')), res=.36)
    c.limb([(X + 1, 0, z + 3), (X - 1.4, 0, z - 3), (X - 1, 0, z - 9), (X + 1.6 + p.hit * 3, 0, z - 14)], [3.4, 3.2, 2.7, .7], '#6a58ac'); c.ball((X + 1.4, 0, z + 2), (3.6, 3.8, 4), '#e6d8f8'); c.ball((X + 4.4, 0, z + 5.6), (3, 3.2, 3), '#e6d8f8')
    for i in range(3): c.ring((X - 1.4 + i * .35 + (i == 2) * .5, 0, z - 4 - i * 3), 2.7 - i * .3, .7, '#c9b6f4', group=1)
    k = s.clay(c); fur(s, k, 80, lambda v, n: (v[:, 2] > z - 1.5) * (v[:, 2] < z + 5.5), (-.2, 0, -1), 3, 1.2, '#fff4ea', lift=.5)
    for y in (-1, 1):
        eye(s, (X + 6, y * 2.1, z + 6), 1.7, '#ff5a8c', '#ffd8e8', side=y, size=.36); T = [(X + 5, y * 1.2, z + 8), (X + 7, y * 3, z + 13), (X + 6.4, y * 6.6, z + 17 + p.b * .4)]; Q = s.tube(T, [.5, .42, .3], '#d8a840', 'horn', 6, 4)
        for q in Q[3:]: s.tube([q, q + V3(.6, y * 1.8, -.6)], [.34, .12], '#f0cc6a', 'horn', 5, 2); s.tube([q, q + V3(.4, -y * 1.2, 1.4)], [.34, .12], '#f0cc6a', 'horn', 5, 2)
        for j in range(2): s.tube([(X + 2.4, y * 2, z - j * 1.6), (X + 5, y * 3.6, z - 3 - j * 2), (X + 4.4 + p.hit * 2, y * 3.4, z - 7 - j * 2)], [.6, .5, .25], '#4c3f8c', 'shell', 6, 3)
    s.mark('head', (X + 5, 0, z + 5))

@foe(112, foot=8, turn=-30, cx=2)
def stag(s, p):
    """樹冠の大鹿。角に若葉を茂らせ、苔の外套をまとう白銀の大鹿"""
    B = p.b * .6; X = -6 - p.wind * 5 + p.hit * 7 - p.hurt * 4; z = 35 + B - p.hit * 1.5; wh, md, dk, hf = '#dfe2da', '#a9b2b2', '#6f7c84', '#3a3440'; c = Clay(.45, 2.4)
    c.ball((X + 9, 0, z + .6), (10.4, 7.8, 10.4), wh); c.ball((X - 3, 0, z), (12, 7.2, 8.6), wh); c.ball((X - 14, 0, z + .4), (9.4, 7.4, 9), wh)
    dn = p.wind * 9 + p.hit * 13; hd = V3(X + 25 + p.hit * 3 + p.wind * 1, 0, z + 23 + B * .6 - dn - p.hurt * -2)
    c.limb([(X + 12, 0, z + 4), (X + 17, 0, z + 12 - dn * .2), (X + 20.4 + p.hit * 2, 0, z + 18 - dn * .7), hd - (1.6, 0, 1)], [8, 6.2, 4.6, 4], wh); nose = V3(10.6 - dn * .12, 0, -4.6 - dn * .26)
    c.ball(hd, (4.6, 3.7, 4), wh); c.rod(hd + (1, 0, -.2), hd + nose * .86, 3.1, 2, wh, k=1.4); c.ball(hd + nose, (1.9, 1.9, 1.7), '#4a4048', k=.4); c.rod(hd + (1, 0, -2.4), hd + nose * .8 + (0, 0, -1.6 - p.hit), 2, 1.3, md, k=.6)
    for y in (-1, 1):
        c.rod(hd + (-2, y * 3, 1.4), hd + (-5, y * 9, 2.4 - p.wind * 2), 1.7, .3, md, k=.7, flat=((1, 0, .5), .5)) # 耳
        st = p.hit * 5 * (1 if y < 0 else .2) - p.wind * 2 * (y < 0); f = X + 12 + y * 2; c.limb([(f - 1, y * 5, z - 4), (f + .8 + st * .3, y * 5.6, z - 14), (f + st * .8 - .8, y * 5.8, 11), (f + st + .2, y * 6, 5), (f + st + 1.2, y * 6, 2.8)], [5.6, 2.9, 1.5, 1.35, 1.5], [wh, md, dk]); c.rod((f + st + 1.4, y * 6, 3), (f + st + 2.6, y * 6, .8), 1.7, 2.3, hf, k=.3)
        r = X - 16 - y * 2; c.limb([(r, y * 4.6, z - 2), (r + 3.4, y * 5.4, z - 11), (r - 5, y * 5.8, 14), (r - 3, y * 6, 5.4), (r - 2, y * 6, 2.8)], [7.2, 4.2, 1.7, 1.35, 1.5], [wh, md, dk]); c.rod((r - 1.8, y * 6, 3), (r - .6, y * 6, .8), 1.7, 2.3, hf, k=.3)
    w = p.wave(.1); c.limb([(X - 22, 0, z + 4), (X - 26, w, z + 4), (X - 28, w * 1.6, z - 1)], [2.6, 2.6, .6], wh)
    k = s.clay(c, tint=lambda v, n, q: np.where((np.abs(q - np.array(rgb(wh))).sum(1) < .05)[:, None], shade(v, 12, 58, ('#8f9aa2', '#bcc4c4', '#dfe2da', '#f2f2e6'), .06, .2), q))
    fur(s, k, 60, lambda v, n: (v[:, 0] > X + 12) * (v[:, 0] < X + 22) * (v[:, 2] > z - 6) * (v[:, 2] < z + 14 - dn * .5) * (n[:, 0] > -.1), (.1, 0, -1), 7, 1.9, '#f6f4e6', lift=.25)
    g = ('#23502c', '#3f7a34', '#74ac44', '#b6dc6a'); moss(s, k, 420, lambda v, n: (v[:, 0] < X + 14) * (v[:, 0] > X - 22) * (v[:, 2] > z - 1 + 5 * noise3(v * .22, 2)) * (n[:, 2] > -.25), g, 3.4, 1.5); moss(s, k, 90, lambda v, n: (v[:, 0] > X + 10) * (v[:, 0] < X + 21) * (n[:, 0] < -.1) * (v[:, 2] > z + 6 - dn * .3), g, 3.2, 1.4)
    for j, x in enumerate((-16, -9, -2, 5)): w = p.wave(j * .2) * 1; vine(s, [(X + x, -7.4, z + 1), (X + x + w * .4, -9, z - 5), (X + x + w, -8.6, z - 11 - (j % 2) * 4)], [.8, .7, .3], '#3f7a34', '#8cc04c', 6, 3.2, 1.4, j)
    for x, y, q in ((-12, -5, '#ffd0e4'), (-4, -6, '#fff4d0'), (3, -5, '#ffd0e4'), (-8, -2, '#fff4d0'), (9, -4.6, '#ffb8d8')): blossom(s, (X + x, y, z + 8.4 - abs(y + 3) * .3), 2.5, (0, -.8, .8), q)
    R = np.random.RandomState(4); br = ['#6e4f38', '#9c7650', '#caa474'] # 角と若葉
    for y in (-1, 1):
        o = hd + V3(-1, y * 2, 3); sw = p.wave(.3) * .5; A = lambda *q: o + V3(q[0] + dn * .55 * q[2] / 24, y * q[1], q[2] - dn * .2 * q[2] / 24); M_ = s.tube([A(0, 0, 0), A(-5, 4, 6), A(-6, 9, 14), A(-1, 12, 22)], [1.9, 1.6, 1.2, .5], br, 'horn', 8, 5)
        for a, b_, e in ((A(-4.4, 3.4, 5), A(1.6, 5.4, 9), A(5, 6, 14)), (A(-6, 7, 11), A(-12, 9.6, 14), A(-15, 11, 20)), (A(-5, 9.6, 15.6), A(-9, 13, 21), A(-9, 14.6, 26)), (A(-3, 11, 19), A(3, 13, 22), A(6, 13.6, 26))): s.tube([a, b_, e], [1.15, .9, .35], br, 'horn', 7, 4); s.clump(e + V3(sw, 0, .4), (4, 3, 3), 15, 4.2, g, droop=.2)
        s.clump(A(-1, 12, 23) + V3(sw, 0, 0), (4.8, 3.6, 3.4), 19, 4.4, g, droop=.2); eye(s, hd + (2.6, y * 3, .9), 1.25, '#ffcf4a', side=y)
        s.ball(A(-9, 14, 17), 1.1, '#ffd84a', 'eye', 8)
    s.mark('head', hd)
