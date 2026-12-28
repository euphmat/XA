# 地下1〜5階　翠の回廊の敵
import math
import numpy as np
from kit3 import *
from clay import Clay
from foe import foe

def fern(s, o, a, L, w=0., col='#5f9a3a', n=4):
    """羊歯の株。a は傾き、L は葉の長さ"""
    o = V3(*o)
    for j in range(n):
        b = a + (j - (n - 1) / 2) * .62 + w * .05; q = np.linspace(0, 1, 9)[:, None]; tip = V3(math.sin(b) * L, -1.5, math.cos(b) * L * .8); Q = o + tip * q + V3(0, 0, -1) * (q ** 2.4) * L * .42 * abs(math.sin(b)); T = unit(np.gradient(Q, axis=0)); s.tube(Q[::2], [.28, .24, .18, .12, .06], mix(col, '#1f3a20', .3), 'leaf', 5, 2)
        for d in (-1, 1): N = np.tile((0, -1, .35), (9, 1)).astype(float); D = unit(np.cross(T, N) * d + T * .7); s.cards(Q, N, D, L * .30 * (1.1 - q[:, 0]) + .4, .55 * (1.15 - q[:, 0]) + .12, mix(col, '#c8e070', .12 + .16 * (j % 3)))

@foe(48, foot=6)
def wolf(s, p):
    """苔狼。背に苔と羊歯を載せた、灰緑の狼"""
    c = Clay(.32, 1.6); B = p.b * .4; dk, md, lt, wh = '#33454c', '#5f7f7c', '#9bb4ac', '#dfe6d4'
    X = -p.wind * 3 + p.hit * 3 - p.hurt * 3; low = p.wind * 4; hz = 21.5 + B - low + p.hit * 1.5; pz = 20 + B * .6 - p.wind * .5 # 胸と腰の高さ
    c.ball((X + 5.5, 0, hz), (6.4, 5, 6.4), md); c.ball((X - 1.5, 0, hz + .4), (6.5, 4.2, 5), md); c.ball((-9 + X * .7, 0, pz), (5.2, 4.4, 5.2), md)
    nk = V3(X + 9, 0, hz + 3.4); hd = V3(X + 14 + p.hit * 1.5, 0, hz + 7 + B * .4 - p.wind * 3.4 + p.hurt * 2); jaw = .10 + p.hit * .8 + p.hurt * .5
    c.rod(nk - (4, 0, 1.6), hd - (1.8, 0, .4), 5, 3.8, md); c.ball(hd, (4.2, 4, 3.6), md)
    c.rod(hd + (2, 0, -.4), hd + (9.4, 0, -1.7 + jaw), 2.3, 1.25, lt, k=1.4); c.ball(hd + (10.2, 0, -.9 + jaw), (.95, 1, .8), '#1c1a26', k=.3) # 鼻先
    u = jaw * .75 + .32; q = V3(7.2 * math.cos(u), 0, -7.2 * math.sin(u)); c.rod(hd + (1.2, 0, -2), hd + (1.2, 0, -1.2) + q, 1.7, .8, lt, k=.5); c.rod(hd + (3, 0, -2), hd + (1.2, 0, -.9) + q, .8, .5, '#a83a4c', k=.1)
    for y in (-1, 1):
        c.rod(hd + (-1.4, y * 2.3, 2), hd + (-3.6 - p.wind * 2, y * 3.2, 8.4 - p.wind * 1.5), 1.75, .3, md, k=.8, flat=((1, 0, .3), .55)); c.rod(hd + (.6, y * 2.6, 2.1), hd + (4, y * 1.9, .9), .8, .5, dk, k=.4) # 耳と眉
        f = X + 7 + y * 1.6; st = p.hit * 5 * (1 if y < 0 else .3); c.limb([(f - .6, y * 3.8, hz - 2), (f - 1.6 + st * .4, y * 4.2, hz - 9 + low * .5), (f - .4 + st, y * 4.2, 2.2)], [3.3, 1.9, 1.35], [md, dk]); c.ball((f + .9 + st, y * 4.2, 1.2), (2.5, 1.9, 1.3), dk) # 前脚
        r = -10 + X * .5 - y * 1.8; c.limb([(r, y * 3.4, pz - .5), (r + 2.6, y * 4.2, pz - 7.4), (r - 2.6, y * 4.2, 7.4), (r - 1, y * 4.2, 2)], [4.3, 2.4, 1.3, 1.3], [md, dk]); c.ball((r + .4, y * 4.2, 1.2), (2.5, 1.9, 1.3), dk) # 後脚
    w = p.wave(.1) * 2.4; c.limb([(-13 + X * .7, 0, pz + 1.6), (-17.6, w * .3, pz + 3.4), (-21, w * .8, pz + 8), (-20.4, w * 1.4, pz + 14)], [1.4, 2, 2.3, .6], [md, lt])
    k = s.clay(c, tint=lambda v, n, q: q * (.62 + .62 * smooth3((v[:, 2:] - 3) / 24)))
    P, N, C = k.pick(640, lambda v, n: (v[:, 2] > 13) * (v[:, 0] < X + 14.2) * (v[:, 0] < X + 9 + 5 * (v[:, 2] > hz + 3)), s.R); s.tufts(P, N, np.stack([-np.ones(len(P)), 0 * P[:, 0], -.45 + 1.1 * (P[:, 0] < -15)], 1), np.where(P[:, 0] > X + 4, 4, 3.1), .92, C * 1.12, lift=.2, bend=.25)
    P, N, C = k.pick(90, lambda v, n: (v[:, 0] > X + 5) * (v[:, 0] < X + 14) * (v[:, 2] < hz + 4) * (v[:, 2] > hz - 3.5) * (n[:, 0] > .1), s.R); s.tufts(P, N, (-.7, 0, -1), 3.6, 1., wh, tip=1.05, lift=.25)
    P, N, C = k.pick(60, lambda v, n: (v[:, 0] > X + 10) * (v[:, 0] < X + 14) * (v[:, 2] > hz + 3) * (abs(n[:, 1]) > .5), s.R); s.tufts(P, N, (-1, 0, -.7), 3.2, .9, lt, tip=1.1, lift=.3) # 頬の毛
    P, N, C = k.pick(420, lambda v, n: (n[:, 2] > .5) * (v[:, 0] < X + 8) * (v[:, 0] > -14) * (v[:, 2] > 15) * (fbm3(v * .3, 4) > .40), s.R); g = np.array([rgb(q) for q in ('#2f5a2c', '#4f8a34', '#86b848', '#c0dc6c')])[s.R.randint(0, 4, len(P))]; s.cards(P, N, N + s.R.randn(len(P), 3) * .7, 1.6, .7, g)
    for x, y, a, q in ((-8, -1.4, -.8, '#5f9a3a'), (-2.4, -2, -.1, '#76ae40'), (3, -.6, .4, '#5f9a3a')): fern(s, (x + X * .8, y, hz + 4), a, 8, p.wave(.2 + x * .05), q)
    for y in (-1, 1): s.ball(hd + (2.9, y * 2.5, .9), .95, '#ffd84a', 'eye', 10, (1.1, .8, .75)); s.ball(hd + (3.7, y * 3.05, .9), .36, '#20101c', 'dark', 8)
    s.tufts(np.array([hd + (x, y * (2.1 - x * .13), -1.6 + jaw * .8) for x in (5, 6.6, 8.4) for y in (-1, 1)]), np.tile((0, 0, -1.), (6, 1)), (.1, 0, -1), 1.9, .42, '#fff8e8', 'bone', lift=.6, bend=0, jit=0, tip=1, root=1)
    s.mark('head', hd + (2, 0, 0))
