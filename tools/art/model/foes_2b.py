# 地下6〜10階　霧雨の水郷の敵（追加分）
import math
import numpy as np
from kit3 import *
from clay import Clay
from foe import foe
from parts import *
from frame import *
from foes_2 import lily, lotus
REED = ('#1f4a48', '#2f7a5c', '#6cb878', '#c4e89c')

@foe(80, fit=True, foot=9, turn=-52, tilt=18)
def crab(s, p):
    """苔甲の沢蟹。苔と水草の茂る甲羅と、大きさの異なる鋏を持つ蟹"""
    B = p.b * .5; X = -2 - p.wind * 2 + p.hit * 3 - p.hurt * 3; z = 13 + B - p.wind * 1.4; md, dk, lt, cl = '#2f7c94', '#1c4660', '#6cc0c8', '#e07848'; c = Clay(.36, 1.2)
    c.ball((X, 0, z + 1), (10, 15, 7.4), md, mat='shell'); c.ball((X + 1.4, 0, z - 2.6), (9.4, 13, 5), '#f0d8b0', mat='shell', k=.5)
    for y in np.linspace(-11, 11, 7): c.rod((X + 7.6 - abs(y) * .26, y, z + 1.4), (X + 10 - abs(y) * .30, y * 1.1, z + 2.2), 1.8, .5, md, mat='shell', k=.5)
    k = s.clay(c, tint=lambda v, n, q: np.where(same(q, md) & ((noise3(v * .34, 4) > .60) & (n[:, 2] > .1))[:, None], col(lt), q))
    for y in (-1, 1):
        s.tube([(X + 7, y * 4, z + 4), (X + 9.6, y * 5, z + 9.6 + B * .4)], [1.3, 1], md, 'shell', 8, 3); s.ball((X + 9.8, y * 5.1, z + 11 + B * .4), 2.5, '#ffd84a', 'eye', 12); s.ball((X + 11.8, y * 5.1 - .4, z + 11.2 + B * .4), 1.1, '#2a1c30', 'dark', 8)
        for i, a in enumerate((-.6, -.05, .5)): w = p.wave(i * .3 + (y > 0) * .4) * .5; h = V3(X - 1 + a * 9, y * 12, z - 1); m = h + V3(a * 6, y * 8, 6 + w); f = V3(h[0] + a * 12, y * (25 - i % 2), .6); s.tube([h, m], [2.1, 1.7], md, 'shell', 8, 3); s.tube([m, m * .4 + f * .6 + V3(0, y * 1.4, 1.4), f], [1.7, 1.4, .3], [cl, dk], 'shell', 8, 3)
        # 鋏。手前が大きい
        G = 1.34 if y < 0 else .86; q = (p.wind, p.hit) if y < 0 else (p.wind * .6, p.hit * .3); h = V3(X + 5, y * 11.6, z); el = h + V3(6, y * 6.4, -2 + q[0] * 8 + q[1] * 2); o = V3(X + (11 if y < 0 else 15) + q[1] * 13 - q[0] * 7, y * ((21 if y < 0 else 15) - q[1] * 8 - q[0] * 5), z + (-2 if y < 0 else 2) + q[0] * (18 if y < 0 else 15) + q[1] * 4 + p.wave(.2 + y * .2) * .7); s.tube([h, el, o], [2.6, 2.4, 2.4 * G], [md, cl], 'shell', 9, 4)
        a = math.radians(28 + q[0] * 42 - q[1] * 26); D = V3(math.cos(a), -y * .22, math.sin(a)); U = V3(-math.sin(a), 0, math.cos(a)); op = .34 + q[0] * .4 + (1 - q[1]) * .16 + p.b * .04; g = Clay(.34, .8); g.ball(o + D * 3.6 * G, (5.4 * G, 3.6 * G, 4.8 * G), cl, ry=-math.degrees(a), mat='shell')
        for t, L in ((1, 11), (-1, 9.4)): e = D * math.cos(op * .7) + U * t * math.sin(op * .7); b = o + D * 6 * G + U * t * 2.2 * G; g.limb([b, b + e * L * .5 * G + U * t * 1.5 * G, b + e * L * G - U * t * .8 * G], [3 * G, 2.5 * G, .5], [cl, '#fff0d8'], mat='shell', k=.6)
        s.clay(g); s.ball(o + D * 3 * G + V3(0, -2.4 * G, 1.8 * G), 1.5 * G, '#ffb880', 'shell', 8)
    for y in (-3, 0, 3): s.tube([(X + 9.4, y, z - 3), (X + 11.4, y * .9, z - 5.4 + p.wave(y * .1) * .5)], [1.1, .5], '#8c5a58', 'shell', 6, 2)
    moss(s, k, 210, lambda v, n: (n[:, 2] > .5) * (fbm3(v * .2, 3) > .36) * (v[:, 0] < X + 6), REED, 3.2, 1.5)
    for q, h in ((-1.1, 12), (-.4, 15), (.3, 13), (.9, 10)): w = p.wave(q) * .8; s.cards(np.array([(X - 4, 4 + q * 3, z + 6.4)]), np.array([(1., -.3, .2)]), np.array([(-.3 + w * .06, q * .6, 1.)]), h, 1.8, '#6cb878' if h > 12 else '#2f7a5c', droop=.12)
    lily(s, (X - 1, -7, z + 7.4), 4.6, up=(.1, -.4, 1)); s.ball((X + 3, -2, z + 8), 1.1, '#d8fbff', 'glow', 8)
    s.mark('head', (X + 9, 0, z + 6)); s.mark('mouth', (X + 26, -12, z + 4))

@foe(84, fit=True, foot=5, turn=-30, tilt=8)
def heron(s, p):
    """霧鷺。霧のような蓑羽をまとう、青白い鷺。長い嘴で貫く"""
    B = p.b * .7; X = -4 - p.wind * 3 + p.hit * 3 - p.hurt * 3; z = 31 + B; wh, bl, dk, gd = '#e8f2f4', '#8cb4cc', '#3c5878', '#f0b048'; c = Clay(.34, 1.4); tl = -8 + p.wind * 10 - p.hit * 12; M = lambda *q: c_at(X, z, -tl, q)
    c.ball(M(0, 0, 0), (11, 6.6, 7), wh, ry=-tl - 6); c.ball(M(6, 0, 2), (6, 5.4, 6), wh)
    hd = V3(X + 13 + p.hit * 13 - p.wind * 9 - p.hurt * 3, 0, z + 26 + B * .4 - p.hit * 15 - p.wind * 3); nk = [M(7, 0, 4), V3(X + 14 - p.wind * 2 + p.hit * 4, 0, z + 9 - p.hit * 2), V3(X + 8 - p.wind * 5 + p.hit * 8, 0, z + 17 - p.hit * 7), hd - V3(1.4, 0, 0)]; c.limb(nk, [4.8, 3.2, 2.5, 2.9], wh); c.ball(hd, (4, 3.3, 3.2), wh); k = s.clay(c)
    d = unit(V3(1, 0, -.12 - p.wind * .10 - p.hit * .22 + p.hurt * .4)); s.tube([hd + d * 2.6, hd + d * 9, hd + d * 21], [1.9, 1.3, .15], [gd, '#ffd488'], 'horn', 8, 3); s.tube([hd + d * 2.6 + V3(0, 0, -1), hd + d * 9 + V3(0, 0, -.8 - p.hurt * 2 - p.hit * .6), hd + d * 18 + V3(0, 0, -.6 - p.hurt * 4 - p.hit)], [1.3, .8, .12], '#c47c34', 'horn', 7, 3)
    for y in (-1, 1):
        eye(s, hd + (1.7, y * 2.6, .8), 1.15, '#ffd43c', side=y, size=.45); s.tube([hd + (2.6, y * 2.2, 1.9), hd + (-2, y * 2.9, 2.3), hd + (-6, y * 2.2, 2)], [.8, 1.3, .4], dk, 'skin', 6, 3)
        w = p.wave(.1 + y * .1) * 1.6; s.cards(np.array([hd + (-3.4, y * 1.2, 1.6)] * 2), np.array([(0, -1., .3)] * 2), np.array([(-1, y * .12, .15 + w * .04), (-1, y * .1, -.2 + w * .05)]), [17, 13], .95, dk, 'skin', shape='feather', droop=.35)
        # 翼
        up = p.wind * 1.15 + p.hit * .6 + p.hurt * .3; a = math.radians(-8 + up * 74 + p.wave(.15) * 4); o = M(3, y * 5.6, 3.6); U = unit(V3(-.94, y * (.10 + up * .5), .02 - .28 * (1 - up) + math.sin(a) * .8 * up)); W = unit(V3(.3 + up * .4, y * -.05, 1 - up * .2)); poly = [(0, 3.4), (8, 5.4), (18, 4.6), (30, 1.6), (33, -1.4), (28, -2), (29, -5), (23, -4.6), (22, -8.4), (16, -7), (13, -9.6), (8, -7.4), (2, -6)]
        rib = lambda u, v: (np.abs((v * .9 + u * .30) % 3 - 1.5) < .24) & (u > 4); panel(s, poly, plane(o, U, W, lambda u, v: .006 * u * u * -y), paintby(bl, (lambda u, v: v > .4 - .02 * u + np.abs(u % 4 - 2) * .5, wh), (lambda u, v: (u > 19) | (v < -5.2 + np.abs(u % 4 - 2) * .5), dk), (rib, '#6890b0')), 'skin', res=.36, sub=2)
        # 脚
        lf = 9 * p.wind * (y < 0); h = M(-1, y * 3, -5); f = V3(X - 1 + y * -3.4 + p.hit * 5 * (y < 0) + lf * .7, y * 3.8, 1 + lf); m = V3((h[0] + f[0]) / 2 - 2.6 + lf * .8, y * 3.6, 14.6 + lf * .8); s.tube([h, h * .5 + m * .5, m], [2.4, 1.3, .85], [wh, '#6a7484'], 'skin', 8, 3); s.ball(m, 1.15, '#56606c', 'horn', 8); s.tube([m, f], [.85, .75], '#56606c', 'horn', 7, 2); [s.tube([f, f + V3(e, t, -.6)], [.8, .3], '#56606c', 'horn', 6, 2) for e, t in ((4.6, -1.8), (5, .2), (4.4, 2), (-3, 0))]
    P = np.array([M(4 - i * 2.2, (i % 3 - 1) * 3.6, 5.4 - i * .3) for i in range(9)]); s.cards(P, np.tile((0, -.7, .7), (9, 1)), np.array([(-1, (i % 3 - 1) * .1, -.24 + p.wave(i * .1) * .06) for i in range(9)]), 19, 1.7, np.array([rgb(q) for q in ('#e8f2f4', '#b8d4e4', '#8cb4cc') * 3]), 'skin', shape='feather', droop=.3) # 蓑羽
    fur(s, k, 26, lambda v, n: (v[:, 0] > X + 6) * (v[:, 2] < z + 8) * (v[:, 2] > z - 3) * (n[:, 0] > .1), (-.3, 0, -1), 7, 1.4, '#c4dcea', lift=.25)
    s.mark('head', hd); s.mark('mouth', hd + d * 18)

@foe(84, fit=True, foot=8, turn=-34, tilt=14)
def eel(s, p):
    """雷鰻。背鰭に稲光を帯びた、群青の大鰻。水面から体を持ち上げる"""
    B = p.b * .8; X = -4 - p.wind * 3 + p.hit * 3 - p.hurt * 3; md, dk, bl, yl = '#2c4c94', '#1c2c5c', '#c8e4f0', '#ffe44a'; c = Clay(.36, .9); w = lambda a: math.sin(2 * math.pi * (p.t + a)) * 1.1
    hd = V3(X + 17 + p.hit * 9 - p.wind * 8 - p.hurt * 4, 0, 33 + B - p.hit * 9 + p.wind * 5); P0 = [(X - 27, 5, 14 + w(.3) * 1.4), (X - 24, 4, 6), (X - 15, 1, 4.4), (X - 3, -1, 5.4), (X + 6, 0, 9), (X + 7 - p.wind * 2, 1, 16), (X - 1 - p.wind * 4, 0, 22 + w(.1)), (X + 1 - p.wind * 5 + p.hit * 3, 0, 31 + B * .6 - p.hit * 5), hd - V3(6, 0, -1.4 + p.hit * -1), hd]
    Q = np.array(c.limb(P0, [.7, 2.6, 4.2, 5.2, 5.6, 5.4, 5, 4.6, 4.5, 4.4], md, sub=4)); u = along(Q); L = u(Q[-1:])[0]
    H = joint(hd, 2 + p.hit * 12 + p.wind * 8); J = joint(hd + V3(0, 0, -2), -12 - p.hit * 32 - p.wind * 8 - p.hurt * 12 - p.b); c.rod(H(0, 0, .4), H(9.4, 0, .2), 4.6, 2.8, md, k=1); c.rod(J(0, 0, -.6), J(8.4, 0, 0), 3.4, 2.2, bl, k=.5); c.rod(J(1, 0, 1), J(7.6, 0, 1.2), 2, 1.4, '#a8365c', k=.1)
    def skin(v, n, q):
        a = u(v); zig = np.abs((a + np.abs((n[:, 2] * 4 + n[:, 1] * 2) % 4 - 2) * 1.6) % 11 - 5.5) < .95; side = (n[:, 1] < .5) & (np.abs(n[:, 2]) < .8); r = np.where((zig & side & (a < L - 4))[:, None], col(yl), np.where((n[:, 2] < -.45)[:, None], col(bl), q)); return np.where(same(q, md), r, q)
    k = s.clay(c, tint=skin); T = unit(np.gradient(Q, axis=0)); i = np.arange(5, len(Q) - 3); Nn = np.array([unit(np.cross(t, (0, 1, 0))) for t in T]); Nn = np.where((Nn[:, 2:3] < 0) & (np.abs(Nn[:, 2:3]) > .1), -Nn, Nn)
    back = lambda j: unit(np.cross(V3(0, -1, 0), T[j])) # 背の向き
    for j in range(5, len(Q) - 3): f = 5.2 * math.sin(math.pi * (j - 3) / (len(Q) - 4)) ** .6 + 1; b = back(j); e = b * .9 - T[j] * .7; s.cards(Q[j:j + 1] + b * 3.4, np.array([(0, -1., .1)]), e[None], f + 2.4, 2, np.array([rgb((yl, '#8cf0ff', '#4c8ce0')[j % 3])]), 'glow' if j % 3 == 0 else 'skin', shape='feather')
    for y in (-1, 1):
        eye(s, H(3.8, y * 3.6, 2.4), 1.5, yl, side=y, size=.42); a = p.wave(.1) * .2 + p.wind * .5; s.cards(np.array([hd + (-5, y * 3.8, -1)] * 3), np.tile((.3, -1, .4), (3, 1)), np.array([(-1, y * (.8 + a), .4), (-.9, y * 1, -.2), (-.7, y * .9, -.8)]), 9, 2.3, np.array([rgb(q) for q in ('#8cf0ff', '#4c8ce0', '#8cf0ff')]), 'skin', shape='feather')
        s.tube([H(8.4, y * 2, -.6), H(12, y * 4.6, -3 + w(.2)), H(11, y * 6, -8 + w(.4))], [.9, .7, .2], '#4c8ce0', 'skin', 6, 4)
    spikes(s, [H(x, y * (2.6 - x * .06), -1.8) for x in (9.4, 6.8, 4.2) for y in (-1, 1)], (.05, 0, -1), 2.3, .6, '#fff8e8'); spikes(s, [J(x, y * 1.7, 1.2) for x in (7.6, 5) for y in (-1, 1)], (.05, 0, 1), 1.8, .5, '#fff8e8')
    R = np.random.RandomState(int(p.t * 6) + 3) # 稲光
    for j, (o, e) in enumerate((((X + 13, -7, 13), (X + 20, -8, 24)), ((X - 12, -6, 14), (X - 17, -6, 27)), ((X - 6, -5, 38), (X + 3, -5, 45)))):
        if p.hurt or (j + int(p.t * 6)) % 3 == 0 and not p.wind and not p.hit: continue
        o, e = V3(*o), V3(*e); s.tube([o] + [o + (e - o) * t + V3(R.uniform(-1, 1) * 2.6, 0, 0) for t in (.3, .55, .8)] + [e], [.2, .75, .8, .6, .1], '#fff48c', 'glow', 5, 1)
    A = np.linspace(0, 2 * math.pi, 15) # 水面の波紋
    for r, q in ((19, '#8cd8e8'), (13, '#d8f8ff')): s.tube([(X - 8 + math.cos(a) * r * 1.2, math.sin(a) * r * .55, .8) for a in A], .8, q, 'glow', 5, 3)
    s.mark('head', hd); s.mark('mouth', H(10, 0, -1))

@foe(84, fit=True, foot=13, turn=-32, tilt=16)
def turtle(s, p):
    """蓮亀。甲羅の池に蓮を咲かせた、おだやかな大亀"""
    B = p.b * .5; X = -2 - p.wind * 3 + p.hit * 5 - p.hurt * 3; z = 15 + B - p.wind * 3; md, dk, bl, sh, rm = '#5c9c74', '#2f5c54', '#e4e4b0', '#8a6a48', '#c8a060'; c = Clay(.38, 1.2)
    c.ball((X, 0, z - 2), (15.6, 12.6, 6), bl, mat='shell'); c.ball((X, 0, z + 1), (17, 14, 11), sh, mat='shell', group=1); c.box((X, 0, z - 12), (30, 30, 12), rm, r=.4, cut=True, group=1); c.ring((X, 0, z), 14.6, 2.3, rm, mat='shell', group=2, k=.4)
    ex = 1 - p.wind * .7; hd = V3(X + 15 + 10 * ex + p.hit * 4, 0, z + 5 * ex + B * .5 + p.hit * 1 + p.hurt * 2); H = joint(hd, p.hit * 12); J = joint(hd + V3(.4, 0, -1.8), -8 - p.hit * 30 - p.hurt * 14)
    c.limb([(X + 10, 0, z), (X + 15 + 4 * ex, 0, z + .6 * ex), hd - V3(1.4, 0, .4)], [5.4, 4.4, 4.4], md, group=3); c.ball(hd, (5, 5, 4.6), md, group=3); c.rod(H(2, 0, 0), H(7.4, 0, -.6), 3.7, 2.4, md, group=3, k=1); c.rod(J(0, 0, -.6), J(5.6, 0, -.2), 2.9, 1.8, bl, group=3, k=.5); c.rod(H(6.6, 0, .4), H(9, 0, -1.8), 1.7, .4, '#d8b060', group=3, k=.3)
    for y in (-1, 1):
        for x, a in ((X + 9, 1), (X - 10, -1)): st = p.hit * 4 * (a > 0); f = V3(x + 3 + a * 2.4 + st, y * 14.4, 2.4); c.limb([(x, y * 9, z - 3), (x + a * 2, y * 13, z - 6 + 1), f], [5.2, 4.7, 4], [md, dk], group=4); [c.rod(f + V3(1.6, t * 2.2, -.6), f + V3(4.6 - abs(t), t * 2.6, -1.4), 1.2, .5, bl, k=.3, group=4) for t in (-1, 0, 1)]
    c.limb([(X - 15, 0, z - 2), (X - 20, p.wave(.1) * 1, z - 3), (X - 24, p.wave(.1) * 2, z - 1)], [2.6, 1.7, .3], md, group=4)
    def pat(v, n, q): # 甲羅の六角の模様
        a, b = (v[:, 0] - X) / 7.6, v[:, 1] / 7.4; r = np.round(b); e = np.abs((a - (r % 2) * .5) % 1 - .5); f = np.abs(b - r); g = (e < .09) | (f > .44); q = np.where((same(q, sh)[:, 0] & g)[:, None], col('#54403c'), np.where((same(q, sh)[:, 0] & (e > .30) & (f < .22))[:, None], col('#b0905c'), q)); return np.where((same(q, md)[:, 0] & (noise3(v * .5, 3) > .62))[:, None], col('#3c7460'), q)
    k = s.clay(c, tint=pat)
    for a in np.linspace(-2.9, .2, 9): s.ball((X + math.cos(a) * 15.6, math.sin(a) * 15.6, z + .4), 1.5, '#e8c884', 'shell', 8)
    t = z + 11.2; s.lathe([(0, -1), (8.6, -1.3), (9.6, .2), (8.2, .9), (7.6, .1), (0, .1)], '#3c8c9c', 'glow', (X - 1, 0, t), (0, 0, 1), 20); s.lathe([(7.6, -.4, '#8a9a7c'), (9.6, -.2, '#8a9a7c'), (9.8, .9, '#b4c094'), (8, 1.1, '#b4c094'), (7.4, .2, '#5c7464')], '#8a9a7c', 'stone', (X - 1, 0, t), (0, 0, 1), 20) # 甲羅の池
    lily(s, (X - 5, -2.6, t + .5), 4.8); lily(s, (X + 3.6, -3.4, t + .5), 4, '#7cb85c'); lily(s, (X - 1, 4, t + .5), 4.4, '#4a9a50'); lotus(s, (X + .4 + p.wave(.2) * .2, 0, t + .8), 9.4); lotus(s, (X - 7.6, -.6, t + .8), 5, '#ffe0a0', '#fff6d8')
    moss(s, k, 90, lambda v, n: (v[:, 2] > z - 1) * (v[:, 2] < z + 5) * (np.hypot(v[:, 0] - X, v[:, 1]) > 12) * (fbm3(v * .2, 5) > .45), REED, 3, 1.4)
    for y in (-1, 1): eye(s, H(3, y * 3.9, 1.7), 1.5, '#ffc84a', side=y); s.tube([H(1.4, y * 4.4, 3.7), H(5.6, y * 3.2, 3.2)], [1, .6], dk, 'skin', 6, 2)
    s.mark('head', hd); s.mark('mouth', H(9, 0, -1))

@foe(80, fit=True, foot=7, turn=-46, tilt=9)
def nixie(s, p):
    """霧の水精。流れる水の髪と衣をまとい、水の珠を操る精霊"""
    B = p.b * 1; X = -p.wind * 3 + p.hit * 4 - p.hurt * 3; z = 24 + B; tl = p.hit * 12 - p.wind * 9 - p.hurt * 8; sk, wt, md, dk, fm = '#c4ecf4', '#58b4e0', '#3484c8', '#285c9c', '#eafcff'; c = Clay(.3, .9); M = lambda *q: c_at(X, z, tl, q); f = lambda a: p.wave(a)
    # 水の衣。裾は渦になって流れる
    pr = [(2.6, 9), (3.4, 5.4), (2.9, 1.6), (4.6, -3), (6.6, -8.4), (7.4 + f(.1) * .4, -13), (5.6, -16.6)]; Q, _ = __import__('clay').curve(pr, 1., 4); sh = math.tan(math.radians(tl)); s.lathe([(r, h, md if h < -11 else wt if h < 2 else '#8cd4f0') for r, h in Q] + [(0, -17, dk)], wt, 'slime', (X, 0, z), (sh, 0, 1), 24)
    for j in range(5): a0 = j * 1.26 + 2 * math.pi * p.t / 5; s.tube([M(math.cos(a0 + u * 2.2) * (4.4 + u * 4.4), math.sin(a0 + u * 2.2) * (4.4 + u * 4.4), 0 - u * 15) for u in np.linspace(0, 1, 6)], [.4, .8, 1.1, 1.3, 1.5, 1.7], [wt, fm], 'slime', 7, 4)
    for r, h, q in ((9.4, -17, fm), (12, -19, wt)): s.tube([(X + math.cos(a) * r, math.sin(a) * r, z + h + math.sin(a * 3 + 2 * math.pi * p.t) * .7) for a in np.linspace(0, 2 * math.pi, 15)], 1.5, q, 'slime', 7, 3)
    hz = 15.4; c.limb([M(0, 0, 8), M(.4, 0, 12)], [1.9, 1.6], sk); hd = M(.6, 0, hz + 1.4); H = joint(hd, -p.hit * 6 + p.hurt * 10); R0 = (6, 6, 6.4); c.ball(hd, R0, sk, k=.4); c.ball(M(0, 0, 7.4), (3.1, 4.2, 3), '#3484c8', k=.2); c.ball(M(0, 0, 9.6), (2.4, 3.6, 1.2), fm, k=.3)
    orb = M(12 + p.hit * 9 - p.wind * 1, -1, 4.6 - p.wind * 2 + p.hit * 4)
    for y in (-1, 1): h = orb + V3(-3.4, y * 3.6, -1.4) if p.wind + p.hit < .5 else orb + V3(-4.4, y * 3, -2 + 0); c.limb([M(0, y * 4, 8.6), M(3.4, y * 6.8, 5.4), h], [1.7, 1.35, 1.35], sk); 
    s.clay(c); face(s, H, R0, '#2c5cc8', open_=p.hit * 1. + p.hurt * .5, blink=p.hurt, w=.46)
    # 髪
    A = np.linspace(-2.5, 2.5, 9)
    s.lathe([(0, 7.4, '#8cd4f0'), (3.6, 6.7, '#8cd4f0'), (6.2, 4, wt), (7, .6, wt), (6.8, -2, md)], wt, 'slime', H(-1.9, 0, .6), (-.42, 0, 1), 22)
    for i, a in enumerate(A):
        o = H(-1.6 - math.cos(a) * 4.4, math.sin(a) * 6, 2 - abs(a) * .5); w = f(i * .16) * 1.4; L = 18 - abs(a) * 1.8; s.tube([o, o + V3(-4 - p.hit * 5, math.sin(a) * 2, -L * .3), o + V3(-5 + w - p.hit * 9, math.sin(a) * 3.4, -L * .66 + p.hit * 4), o + V3(-7.4 - w - p.hit * 12, math.sin(a) * 4, -L + p.hit * 8)], [2.4, 2.6, 1.9, .3], [md, wt, fm], 'slime', 8, 4)
    for y, L in ((-3.8, 5.4), (-1.4, 4.4), (1.6, 4.6), (4, 5.4)): o = H(3.2, y, 5.6); s.tube([o, H(6.2 - abs(y) * .32, y * 1.18, 3.4), H(6.2 - abs(y) * .5, y * 1.36, 5.6 - L)], [1.7, 1.5, .4], ['#8cd4f0', wt], 'slime', 7, 3)
    for y in (-1, 1): s.cards(np.array([H(-1, y * 6, 1)] * 3), np.tile((.3, -1, .2), (3, 1)), np.array([(-.7, y, .9), (-.9, y, .3), (-.8, y * .9, -.3)]), [7.4, 7, 5.4], 1.5, np.array([rgb(q) for q in (fm, '#8cd4f0', fm)]), 'skin', shape='feather') # 鰭の耳
    lotus(s, H(-1.4, -3.8, 6), 3.4); s.ball(M(3.4, 0, 6.4), 1.2, '#ffe48c', 'gem', 8)
    s.ball(orb, 3.7 + p.wind * 1.4 + p.b * .2, wt, 'gem', 14); s.ball(orb + V3(1.2, -1.6, 1.4), 1.4, '#ffffff', 'glow', 8)
    for i in range(5): a = i * 1.26 + 2 * math.pi * p.t; s.ball(M(math.cos(a) * 14, math.sin(a) * 12, -2 + (i * 7 % 5) * 5 + p.wave(i * .2) * 1.4), 1.6 - i % 3 * .35, ('#8cd4f0', fm)[i % 2], 'gem', 8)
    s.mark('head', hd + V3(3, 0, -1)); s.mark('mouth', orb)

@foe(150, fit=True, foot=22, turn=-40, tilt=24)
def manta(s, p):
    """雲水の大エイ。雲の縁取りと渦の紋を持つ、霧の空を泳ぐ大エイ"""
    B = p.b * 1.6; X = 2 - p.wind * 7 + p.hit * 9 - p.hurt * 5; z = 34 + B - p.hit * 4 + p.wind * 5; md, dk, lt, wh = '#4a7cb4', '#28467c', '#8cc0e0', '#f0f8fc'; c = Clay(.5, 1.6); pit = p.wind * 14 - p.hit * 16
    M = lambda *q: c_at(X, z, -pit, q); fl = p.wave(.1) * .5 + p.wind * .8 - p.hit * .7
    c.push((X, 0, z), ry=-pit); c.ball((2, 0, 0), (24, 12, 6.4), md); c.ball((3, 0, -2.4), (22, 11, 5), wh, k=.6); c.pop()
    k = s.clay(c); bend = lambda u: .5 + 11 * fl * (u / 46) ** 2 + math.sin(2 * math.pi * p.t) * .6
    for y in (-1, 1): # 大きな鰭
        poly = [(6, 24), (14, 25), (26, 16), (38, 2), (47, -14), (45, -19), (36, -13), (24, -15), (12, -21), (4, -24)]
        t3 = lambda dz: (lambda u, v: np.stack([X + v * math.cos(math.radians(pit)) - 0 * u, y * u * (1 - .004 * u * abs(fl)), z + v * math.sin(math.radians(pit)) + 5 * np.exp(-(u / 13.) ** 2) + dz + .5 * np.abs(u) * .06 + (9 * fl + 2.4 * math.sin(2 * math.pi * (p.t - .12))) * (u / 40) ** 2], -1))
        ring = lambda a, b, r, w: (lambda u, v: np.abs(np.hypot(u - a, v - b) - r) < w); edge = lambda u, v: (u > 33) & (v < -8) | (u + v * .9 > 36.4 + np.sin(u * .9) * .8) | (v < -.0 - 11 - .10 * u + np.sin(u * .8) * 1.1)
        panel(s, poly, t3(0), paintby(md, (lambda u, v: u < 14 - v * .2, '#3c6aa4'), (lambda u, v: edge(u - 2.6, v - 1.6) | edge(u + 2.4, v - 3), lt), (edge, wh), (ring(20, 4, 6.4, 1), wh), (ring(20, 4, 3, .9), lt), (lambda u, v: np.hypot(u - 32, v + 3) < 2.4, wh), (lambda u, v: np.hypot(u - 14, v + 9) < 2, lt)), 'skin', res=.55)
        # 頭の鰭
        s.tube([M(19, y * 8, .6), M(26, y * 10, 0), M(32 + p.hit * 2, y * 8.4, -3 + p.wave(.2) * 1)], [4, 3.2, 1.2], [md, lt], 'skin', 9, 4); s.ball(M(18.6, y * 10.6, 2), 2.5, '#ffe48c', 'eye', 12); s.ball(M(20, y * 12.2, 2.6), 1.1, '#1c2440', 'dark', 8)
    s.tube([M(22, y, -1.8) for y in np.linspace(-7, 7, 5)], [.8, 1.3 + p.hit * 1.4, 1.5 + p.hit * 1.6, 1.3 + p.hit * 1.4, .8], '#1f2f5c', 'dark', 7, 3)
    T = [M(-22, 0, 1), M(-32, p.wave(.2) * 2, 2 + p.wave(.0) * 1.4), M(-44, p.wave(.35) * 4, 1 + p.wave(.15) * 3 + p.wind * 7), M(-58, p.wave(.5) * 6, 5 + p.wave(.3) * 4 + p.wind * 14)]; Q = s.tube(T, [3, 2, 1.4, .3], [md, lt, wh], 'skin', 8, 6)
    s.cards(np.array([M(-19, 0, 4)] * 3), np.tile((0, -1, .2), (3, 1)), np.array([(-.5, 0, 1), (-1, 0, .8), (-1, 0, .3)]), 12, 3, np.array([rgb(q) for q in (md, lt, md)]), 'skin', shape='feather') # 背鰭
    for i in range(5): s.ball(M(13 - i * 7, 0, 7.4 - abs(i - 1.4) * .7), 1.9 - abs(i - 2) * .2, '#ffe48c', 'glow', 10, (1.3, 1, .7)) # 背の灯り
    R = np.random.RandomState(8) # 体の縁にたなびく雲
    for i, (y, u, v) in enumerate(((-1, 45, -20), (-1, 38, -17), (-1, 30, -16), (-1, 21, -18), (-1, 12, -23), (1, 45, -20), (1, 38, -17), (1, 29, -16), (1, 20, -18), (1, 11, -23))):
        v += 4; o = V3(X + v * math.cos(math.radians(pit)) + p.wave(i * .2) * .8, y * u * .96, z + v * math.sin(math.radians(pit)) + 5 * math.exp(-(u / 13.) ** 2) + .03 * u + (9 * fl + 2.4 * math.sin(2 * math.pi * (p.t - .12))) * (u / 40) ** 2); [s.ball(o + V3(*d), r, q, 'glow', 10, (1.3, 1.2, .55)) for d, r, q in (((0, 0, 0), 3.6, wh), ((-4, 2.4, .2), 2.8, '#dcecf6'), ((-3.4, -2.6, .4), 2.4, wh))]
    s.mark('head', M(18, 0, 3)); s.mark('mouth', M(25, 0, -2))

@foe(140, fit=True, foot=10, turn=-42, tilt=13)
def hermit(s, p):
    """廃塔の大宿借。沈んだ塔を背負い、大きな鋏で通路を塞ぐ宿借"""
    B = p.b * .8; X = -6 - p.wind * 4 + p.hit * 6 - p.hurt * 4; z = 19 + B - p.wind * 2; md, dk, lt, cr = '#b0586c', '#5c2c4c', '#e8a08c', '#fff0d8'; st, sd, sl = '#a4ac98', '#6c7c78', '#d0d4b4'; c = Clay(.46, 1.8)
    c.ball((X + 9, 0, z), (14, 13, 10), md, mat='shell'); c.ball((X + 18, 0, z + 2), (8, 9.4, 7.4), md, mat='shell'); c.ball((X + 20, 0, z - 3), (6, 7, 4), lt, mat='shell', k=.8); s.clay(c, tint=lambda v, n, q: np.where(same(q, md) & (noise3(v * .3, 4) > .62)[:, None], col('#c87478'), q))
    # 塔
    tl = -14 + p.wave(.05) * 1 - p.wind * 5 + p.hit * 9; O = V3(X - 9, 0, z + 1); a = math.radians(tl); M = lambda *q: c_at(O[0], O[2], tl, q); ax = (math.sin(a), 0, math.cos(a)); t = Clay(.5, .4); t.push(O, ry=tl); t.ball((0, 0, 0), (19, 18, 12), sd, mat='stone'); t.pop()
    prof = [(18, -2, sd), (18.4, 5, st), (16.4, 7, sl), (15, 8, st), (14.4, 22, st), (13.6, 34, st), (15.4, 36, sl), (15.8, 39, sl), (14, 40.4, sd), (12.4, 41, st), (11.6, 52, st), (13.4, 54, sl), (13.8, 58, sl), (11, 58.4, sd), (10.6, 54, '#3a4450'), (0, 53, '#3a4450')]
    s.clay(t); s.lathe(prof, st, 'stone', O, ax, 26)
    R = np.random.RandomState(4)
    for h0, h1, r, n in ((8.6, 13, 15.1, 9), (13.8, 18, 14.8, 9), (19, 23.4, 14.6, 9), (24.4, 28.6, 14.3, 9), (29.6, 33.6, 14, 9), (42, 46, 12.4, 8), (47, 51, 12.1, 8)): # 石積み
        for j in range(n):
            b = -2.9 + (j + (int(h0) % 2) * .5) * (3.3 / n); 
            if R.rand() < .42: continue
            w = 3.0 / n * .46; e = lambda q, h, d=.35: M(math.cos(q) * (r + d), math.sin(q) * (r + d), h); s.slab([e(b - w, h0), e(b + w, h0), e(b + w, h1), e(b - w, h1)], .3, (sl, '#8c9888', '#b8bca0')[R.randint(3)], 'stone', n=(math.cos(b), math.sin(b), 0), bevel=.10, edge=1)
    for b, h, r, w, H_ in ((-1.35, 14, 15.2, 3.2, 10), (-.35, 27, 14.6, 2.4, 7), (-1.0, 44, 12.6, 2, 6)): # 窓と扉
        d = V3(math.cos(b), math.sin(b), 0); q = V3(-math.sin(b), math.cos(b), 0); e = lambda u, v, o: M(*(d * (r + o) + q * u + V3(0, 0, h + v))); s.slab([e(-w * 1.4, -1, .4), e(w * 1.4, -1, .4), e(w * 1.4, H_ * .7, .4), e(0, H_ * 1.12, .4), e(-w * 1.4, H_ * .7, .4)], .5, sl, 'stone', n=d, bevel=.08); s.slab([e(-w, 0, 1), e(w, 0, 1), e(w, H_ * .62, 1), e(0, H_ * .94, 1), e(-w, H_ * .62, 1)], .3, '#ffd46c' if h != 14 else '#26303c', 'glow', n=d, bevel=.06, edge=1)
    for i in range(7): b = -2.7 + i * .52; e = M(math.cos(b) * 12.6, math.sin(b) * 12.6, 59); i != 3 and i != 4 and s.gem(e - V3(0, 0, 1.6), 2.4, 6, sl, ax, 4, 'stone', .9) # 欠けた胸壁
    K = Clay(.6, 1); K.push(O, ry=tl); K.rod((0, 0, 4), (0, 0, 57), 15.6, 12, st, mat='stone'); K.pop(); k = K.mesh(); k.stage = s; moss(s, k, 260, lambda v, n: (n[:, 1] < .4) * (fbm3(v * .09, 6) > .56) + .5 * (n[:, 2] > .6), REED, 4.6, 2.1)
    for b, h, L in ((-1.9, 40, 24), (-.75, 38, 17), (-1.2, 57, 15)): o = M(math.cos(b) * 15.4, math.sin(b) * 15.4, h); f = p.wave(b) * 1.2; vine(s, [o, o + V3(.6, -1.4, -L * .5), o + V3(f, -.4, -L)], [1.1, .9, .4], '#2f7a5c', '#6cb878', 9, 4.4, 1.7, int(h))
    for b, h, r in ((-2.3, 9, 3.4), (-1.75, 5, 2.6), (-.7, 7, 3)): s.lathe([(r, 0, '#e8d8c0'), (r * .7, r * .8, '#c8b8a8'), (r * .3, r * 1, '#5c5060'), (0, r * .7, '#5c5060')], '#e8d8c0', 'shell', M(math.cos(b) * 17.4, math.sin(b) * 17.4, h), (math.cos(b), math.sin(b), .3), 10) # 藤壺
    for y in (-1, 1):
        e = V3(X + 25, y * 4.4, z + 13 + B * .5); s.tube([(X + 21, y * 3.6, z + 5), e], [1.9, 1.4], lt, 'shell', 8, 3); s.ball(e + V3(.4, 0, 1.4), 3, '#8cf0e0', 'eye', 12); s.ball(e + V3(2.8, -.6, 1.6), 1.3, '#1c2440', 'dark', 8); s.tube([(X + 24, y * 6, z + 3), (X + 32, y * 10, z + 9 + p.wave(.2) * 1), (X + 40, y * 13, z + 6 + p.wave(.4) * 2)], [1.1, .8, .2], lt, 'horn', 6, 4)
        for i, (x, ax_) in enumerate(((14, 12), (5, 4), (-3, -5))): w = p.wave(i * .3 + (y > 0) * .4) * .8; h = V3(X + x, y * 10, z - 2); m = h + V3(ax_ * .5, y * 12, 9 + w); f = V3(X + x + ax_, y * (32 - i * 1.4), .8); s.tube([h, m], [3.8, 3], md, 'shell', 9, 3); s.tube([m, m * .4 + f * .6 + V3(0, y * 2, 2), f], [3, 2.4, .4], [lt, dk], 'shell', 9, 3)
        G = 2.2 if y < 0 else 1.45; q = (p.wind, p.hit) if y < 0 else (p.wind * .5, p.hit * .4); h = V3(X + 17, y * 9, z); el = h + V3(9, y * 11, 1 + q[0] * 10); o = V3(X + 29 + q[1] * 12 - q[0] * 12, y * ((23 if y < 0 else 17) - q[1] * 9), z + (-3 if y < 0 else 2) + q[0] * 26 + q[1] * 5 + p.wave(.2 + y * .2) * .8); s.tube([h, el, o], [4.6, 4, 3 * G], [md, md], 'shell', 10, 4)
        an = math.radians(16 + q[0] * 52 - q[1] * 12); D = V3(math.cos(an), -y * .22, math.sin(an)); U = V3(-math.sin(an), 0, math.cos(an)); op = .34 + q[0] * .35 + (1 - q[1]) * .16 + p.b * .03; g = Clay(.46, 1); g.ball(o + D * 3.6 * G, (5.4 * G, 3.8 * G, 4.8 * G), md, ry=-math.degrees(an), mat='shell')
        for t_, L in ((1, 11), (-1, 9.4)): e = D * math.cos(op * .7) + U * t_ * math.sin(op * .7); b = o + D * 6 * G + U * t_ * 2.2 * G; g.limb([b, b + e * L * .5 * G + U * t_ * 1.5 * G, b + e * L * G - U * t_ * .8 * G], [3 * G, 2.5 * G, .5], [md, cr], mat='shell', k=.8); [g.ball(b + e * L * u * G - U * t_ * 1.6 * G, 1 * G * .8, cr, mat='shell', k=.3) for u in (.3, .55)]
        s.clay(g, tint=lambda v, n, q: np.where(same(q, md) & (noise3(v * .3, 9) > .62)[:, None], col('#c87478'), q))
    s.mark('head', (X + 23, 0, z + 8)); s.mark('mouth', (X + 52, -16, z + 2))

@foe(136, fit=True, foot=8, turn=-32, tilt=9)
def kelpie(s, p):
    """水鏡の幻馬。水が流れるたてがみと尾、鏡のように光る蹄を持つ馬"""
    B = p.b * .7; X = -8 - p.wind * 5 + p.hit * 9 - p.hurt * 4; md, dk, lt, wt, fm = '#3a5c94', '#223866', '#6c94c4', '#4cb8e4', '#e8fcff'; rr = p.wind * 1. ; z = 40 + B; c = Clay(.46, 2.2); pt = p.wind * 22 - p.hit * 8 # 溜めでは前脚を上げる
    hp = V3(X - 16, 0, z - 1); R_ = lambda *q: c_at(hp[0], hp[2], -pt, q)
    c.ball(hp, (11, 9, 11), md); c.ball(R_(14, 0, .4), (13, 8.4, 9.4), md, ry=-pt); c.ball(R_(29, 0, 2), (10, 8.6, 11.4), md, ry=-pt)
    hd = R_(49 + p.hit * 8, 0, 33 + B * .5 - p.hit * 12 - p.wind * 3 + p.hurt * 3); c.limb([R_(31, 0, 6), R_(38 + p.hit * 2, 0, 17 - p.hit * 2), hd - V3(4.6, 0, 3), hd], [10, 7.2, 5.6, 5], md); H = joint(hd, -40 + p.hit * 26 - p.wind * 6 + p.hurt * 16); c.rod(H(0, 0, 0), H(10, 0, -.4), 5, 3.4, md, k=1.6); c.ball(H(13, 0, -.6), (3.6, 3, 3), lt, k=1); c.rod(H(4, 0, -3), H(11.4, 0, -3.6 - p.hit * 1.6), 2.6, 1.8, md, k=.8)
    hoof = []
    for y in (-1, 1):
        c.rod(H(-2.4, y * 2.6, 3.4), H(-4.6, y * 3.8, 9.6), 2, .4, md, k=.6, flat=((1, 0, .3), .6))
        up = p.wind * (1 if y < 0 else .8); st = p.hit * 11 * (1 if y < 0 else .2); sh = R_(30, y * 5.4, -4); kn = sh + V3(3 + up * 9 + st * .5, y * 1.4, -15 + up * 10 + st * .3); f = kn + V3(-1 - up * 6 + st * .7, 0, -(kn[2] - 3.4) * (1 - up) - up * 11 + (y < 0) * p.hit * 4); c.limb([sh, kn, kn * .4 + f * .6, f], [6.4, 3, 2.1, 2.3], [md, dk]); hoof.append(f)
        r = X - 18 - y * 2 - p.hit * 5; c.limb([(r + 2, y * 5.4, z - 4), (r + 6, y * 6.8, z - 15), (r - 4.6, y * 7, 16), (r - 2.4, y * 7, 9), (r - 2, y * 7, 3.4)], [8.4, 5, 2.5, 2.1, 2.3], [md, dk]); hoof.append(V3(r - 2, y * 7, 3.4))
    k = s.clay(c, tint=lambda v, n, q: np.where(same(q, md), np.where(((noise3(v * .22, 6) > .66) & (v[:, 2] > 26))[:, None], col('#6c94c4'), shade(v, 10, 74, ('#263e70', '#30508a', '#4068a4', '#5480b8'), .06, .12)), q))
    for f in hoof: s.lathe([(0, 1.6), (2.4, 1.4), (2.9, 0), (3.6, -3), (0, -3.2)], '#c8f0ff', 'metal', f, (0, 0, 1), 14); s.tube([f + V3(math.cos(a) * 2.9, math.sin(a) * 2.9, 1.2 + (i % 2) * 1.4) for i, a in enumerate(np.linspace(0, 2 * math.pi, 9))], 1.3, wt, 'slime', 6, 2); f[2] < 6 and s.tube([(f[0] + math.cos(a) * 6.4, f[1] + math.sin(a) * 5, .6) for a in np.linspace(0, 2 * math.pi, 11)], .5, '#8cd8e8', 'glow', 5, 3)
    for y in (-1, 1): eye(s, H(3.6, y * 4.2, 1.8), 1.7, '#8cfff0', side=y, size=.36); s.ball(H(14.8, y * 1.9, .2), .7, dk, 'dark', 6)
    cs = [dk, '#2c7cc0', wt, fm]
    A = [R_(29, 0, 14), R_(33, 0, 21 - p.hit), hd + V3(-9, 0, -4), hd + V3(-7, 0, 1), hd + V3(-3.6, 0, 4.4)]; from_ = np.array(__import__('clay').curve(A, 1., 5)[0]) # たてがみ
    for i, o in enumerate(from_[::1]):
        w = p.wave(i * .09) * 2; L = 15 + (i % 3) * 3.4; y = (-2.4, 1.6, -.4)[i % 3]; s.tube([o + V3(0, y * .4, -1), o + V3(-L * .34, y - 1, 2.4 + w * .2), o + V3(-L * .72, y * 1.6 - 1, -1.4 + w * .6), o + V3(-L * 1.06, y * 1.8, 1.4 + w * 1.2)], [2.6, 2.7, 1.9, .2], cs[1:] if i % 3 else cs[:3], 'slime', 8, 4)
    for i in range(4): o = H(-1 + i * 1.4, (i % 2 - .5) * 2, 4.4); s.tube([o, o + V3(2, 0, 2.2), H(6 + i * 1.6, (i % 2 - .5) * 3, 4 - i * .4)], [1.8, 1.6, .3], cs[1:], 'slime', 7, 3)
    for i in range(7): o = hp + V3(-9.4, (i % 3 - 1) * 1.6, 5); w = p.wave(i * .11) * 2.4; L = 30 + i % 3 * 5; s.tube([o, o + V3(-7, 0, 3 - i * .4), o + V3(-13 + w * .4 - i * .4, (i % 3 - 1) * 2, -L * .36), o + V3(-13 + w - i * .8, (i % 3 - 1) * 3, -L * .72), o + V3(-19 + w * 1.4 - i, (i % 3 - 1) * 3.4, -L)], [2.6, 3.2, 3.2, 2.4, .3], cs[1:] if i % 2 else cs[:3], 'slime', 8, 4)
    o = H(1.4, 0, 5.4); s.gem(o, 1.8, 9, '#c8f0ff', (.8, 0, 1), 6) # 額の氷晶
    for i in range(6): a = i * 1.05 + 2 * math.pi * p.t / 6; s.ball((X + math.cos(a) * 34, math.sin(a) * 14, 22 + (i * 5 % 7) * 6 + p.wave(i * .3) * 2), 1.5 + i % 2 * .6, (wt, fm)[i % 2], 'gem', 8)
    s.mark('head', hd); s.mark('mouth', H(15, 0, -2))

@foe(130, fit=True, foot=16, turn=-40, tilt=15)
def toad(s, p):
    """千年大蝦蟇。苔むした背に祠と灯籠を載せ、数珠を掛けた老いた大蝦蟇"""
    B = p.b * 1.1; X = -4 - p.wind * 4 + p.hit * 4 - p.hurt * 4; z = 27 + B * .6 - p.wind * 4 + p.hit * 4; md, dk, bl, wt = '#7a8448', '#454c34', '#ecdca0', '#a8a45c'; c = Clay(.5, 3.4)
    c.ball((X - 6, 0, z), (26, 24, 21), md, ry=-12); c.ball((X + 13, 0, z + 9), (19, 21.4, 14.6), md); th = 1 + p.wind * .5 + p.b * .05; c.ball((X + 11, 0, z - 7), (20, 19, 15), bl, k=1.4); c.ball((X + 23, 0, z - 1.6), (8 * th, 13 * th, 7.4 * th), '#f4e8b8', k=1.6)
    m = p.hit * 7 + p.hurt * 2; c.box((X + 27, 0, z + 6.4), (11, 19, .9 + m * .5), '#5c2040', r=.6, cut=True, k=.3)
    for y in (-1, 1):
        c.ball((X + 13, y * 12.6, z + 22), (7.4, 7, 7.4), md, k=2); c.limb([(X - 14, y * 18, z - 5), (X + 6, y * 30, z - 2), (X - 11, y * 31, 5.4)], [12, 9.6, 5], md); c.limb([(X - 11, y * 31, 5.4), (X + 2, y * 32, 3.6), (X + 9, y * 32.6, 2.4)], [4.6, 3.8, 3.2], md)
        fx = X + 24 + p.hit * 4; c.limb([(X + 15, y * 18, z - 6), (X + 17, y * 25, 14), (fx, y * 23.6, 3.8)], [7.4, 5.4, 4.2], [md, dk])
        for d in (-1.2, 0, 1.2): c.rod((fx, y * 23.6, 3), (fx + 9 - abs(d) * 1.4, y * 23.6 + d * 5.4, 1.7), 2.1, 2.5, wt, k=.6); c.rod((X + 7, y * 32.6, 2.8), (X + 16 - abs(d) * 1.4, y * 32.6 + d * 4.8, 1.6), 1.9, 2.3, wt, k=.6)
    R = np.random.RandomState(6)
    for i in range(34): a, b = R.uniform(-2.9, .3), R.uniform(.05, 1.2); q = V3(X - 6 + math.cos(a) * math.cos(b) * 25, math.sin(a) * math.cos(b) * 23.4, z + 1 + math.sin(b) * 20.4); c.ball(q, R.uniform(1.5, 3), wt, k=.8) # いぼ
    def skin(v, n, q): r = shade(v, 4, 58, ('#4c5038', '#646c40', '#7a8448', '#949c58'), .12, .14); r = np.where((noise3(v * .16, 7) > .63)[:, None], r * .74, r); return np.where(same(q, md), r, np.where((same(q, bl)[:, 0] & (np.abs(v[:, 2] % 5 - 2.5) < .5))[:, None], q * .84, q))
    k = s.clay(c, tint=skin); moss(s, k, 420, lambda v, n: (n[:, 2] > .3) * (v[:, 0] < X + 6) * (v[:, 2] > z + 2) * (fbm3(v * .1, 5) > .38), REED, 4.4, 1.9)
    for y in (-1, 1): o = V3(X + 15.6, y * 14.6, z + 23); s.ball(o, 5.4, '#ffc83c', 'eye', 16, (1, .9, 1)); s.slab([o + V3(3.4, y * 2.4, 0) + V3(0, u, v) for u, v in ((-3.2, 0), (0, -1.5), (3.2, 0), (0, 1.5))], .8, '#2a1c28', 'dark', n=(1, y * .4, 0)); s.tube([o + V3(-2, -y * 4, 5.4), o + V3(3.4, 0, 5), o + V3(2, y * 5, 2.4)], [2, 2.4, 1.2], md, 'skin', 8, 4); s.ball((X + 31, y * 4, z + 12), 1, dk, 'dark', 6) # 半ば閉じた瞼
    if p.hit: s.tube([(X + 27, 0, z + 6), (X + 40, 0, z + 8), (X + 50, 0, z + 3), (X + 55, 0, z + 5)], [4.6, 3.4, 3, 4.6], '#f0708c', 'slime', 12, 5)
    A = np.linspace(-1.75, 1.75, 15) # 数珠
    for i, a in enumerate(A): s.ball((X + 13 + math.cos(a) * 19.4, math.sin(a) * 23, z - 1 - 9.4 * math.cos(a) + (p.wind * -2)), 3.1 if i != 7 else 4.4, ('#a83c34', '#c86440')[i % 2] if i != 7 else '#3cd8b0', 'gem' if i == 7 else 'shell', 12)
    # 背の祠
    o = V3(X - 13, 0, z + 18.4); st, sl, sd = '#98a094', '#c4c8b0', '#66726e'; t = Clay(.42, .4); t.push(o, ry=-8); t.box((0, 0, 0), (9, 9.6, 2.4), sd, r=.8); t.box((0, 0, 7.4), (6.4, 7, 6), st, r=.7); t.box((6, 0, 7), (3, 3.6, 4), '#2a2430', r=.4, cut=True); t.box((0, -7, 7), (3, 3, 4), '#2a2430', r=.4, cut=True); t.pop(); s.clay(t); M = lambda *q: c_at(o[0], o[2], -8, (q[0], q[1], q[2]))
    s.lathe([(13.4, 0, sl), (13, 1.8, sl), (8, 5, '#58706c'), (3, 10, '#58706c'), (1.4, 11, sl), (0, 11.4, sl)], sl, 'stone', M(0, 0, 13), (math.sin(math.radians(-8)), 0, 1), 4, False); s.ball(M(0, 0, 25.4), 1.9, sl, 'stone', 8); s.ball(M(2.6, 0, 7), 2.6, '#ffd46c', 'lamp', 10); s.ball(M(0, -4.4, 7), 2.6, '#ffd46c', 'lamp', 10)
    for x, y, h, r in ((3, -17, 38, 4.6), (-24, -10, 33, 4), (-3, -20.6, 32, 3.2)): b = V3(X + x, y, h + B * .6); s.tube([b, b + V3(-.4, -.8, r * 1.1)], [r * .34, r * .28], '#f4e6c4', 'bone', 8, 2); s.lathe([(0, r * .7, '#5cc8c0'), (r * .6, r * .54, '#5cc8c0'), (r, 0, '#2f8c94'), (r * .8, -.4, '#e8f8e0'), (0, -.4, '#e8f8e0')], '#5cc8c0', 'leaf', b + V3(-.4, -.8, r * 1.1), (-.1, -.3, 1), 16)
    lily(s, (X - 26, 6, z + 13), 7, up=(-.4, -.2, 1)); lotus(s, (X - 27, 3, z + 14), 5.4)
    s.mark('head', (X + 15, -12, z + 17)); s.mark('mouth', (X + 34, 0, z + 5))

@foe(192, fit=True, foot=20, turn=-40, tilt=7, cx=4, colors=64)
def jellyqueen(s, p):
    """霧海の女王。光る傘を冠のように戴き、水衣のような長い触手をまとう、海月の女王"""
    q = p.wave(0); X = -6 - p.wind * 4 + p.hit * 8 - p.hurt * 5; z = 107 + p.b * 2.4 + p.hit * -3; w = 41 + q * 2 + p.wind * 4 - p.hit * 3; h = 34 - q * 1.6; fm, lt, md, dk, pk, gd = '#f0faff', '#a8dcff', '#6ca0f0', '#4a48a8', '#ff9cd8', '#ffd86c'; f = p.wave; tl = p.hit * 3 - p.wind * 6; ax = V3(math.sin(math.radians(tl)) + .10, 0, 1)
    prof = [(w * math.sin(a) * (1 + .04 * math.sin(a * 3)), h * math.cos(a), k) for a, k in zip(np.linspace(0, 1.66, 13), [fm] * 2 + ['#d0ecff'] * 2 + [lt] * 3 + ['#8cbcf8'] * 2 + [md] * 2 + ['#7c7ce4'] * 2)] + [(w * .94, -5, pk), (w * .8, -2, '#5a50b8'), (w * .4, 3, dk), (0, 4, dk)]
    s.lathe(prof, lt, 'glass', (X, 0, z), ax, 36); C = lambda *v: V3(X, 0, z) + rot_to((0, 0, 1), unit(ax)) @ np.array(v, float)
    n = 18
    for i in range(n): # 傘の縁の飾り
        a = i / n * 2 * math.pi; r = w * .98; o = C(math.cos(a) * r, math.sin(a) * r, -3); s.ball(o, 4.6, '#ffc4ec', 'slime', 10, (1, 1, .85)); s.tube([o, o + V3(0, 0, -5), o + V3(f(i * .11) * 1.2, 0, -10)], [1.7, 1.4, .4], pk, 'slime', 7, 3); s.ball(o + V3(f(i * .11) * 1.2, 0, -10.6), 1.9, gd, 'gem', 8)
    for j in range(9): # 傘の筋と灯り
        a = -2.7 + j * .62; s.tube([C(w * math.sin(u) * 1.015 * math.cos(a), w * math.sin(u) * 1.015 * math.sin(a), h * math.cos(u) * 1.015) for u in np.linspace(.42, 1.44, 6)], [.5, .9, 1.1, 1.2, 1.1, .7], '#e4f6ff', 'glow', 6, 3)
        u = .98; v = C(w * math.sin(u) * 1.02 * math.cos(a + .31), w * math.sin(u) * 1.02 * math.sin(a + .31), h * math.cos(u) * 1.02); s.ball(v, 3.4, '#fff2b0', 'glow', 12, (1, 1, 1.2)); s.ball(v + unit(v - V3(X, 0, z)) * 1.8, 1.7, '#ffffff', 'glow', 8)
    A = np.linspace(0, 2 * math.pi, 9, endpoint=False) # 冠
    for i, a in enumerate(A): b = C(math.cos(a) * 13, math.sin(a) * 13, h - 2.6); d = unit(V3(math.cos(a) * .42, math.sin(a) * .42, 1)); L = 17 if i % 2 == 0 else 11; s.tube([b, b + d * L * .5, b + d * L], [2.6, 1.9, .2], [gd, '#fff4c0'], 'gold', 8, 3); i % 2 == 0 and s.ball(b + d * (L + .4), 1.7, '#7cf0ff', 'gem', 8)
    s.tube([C(math.cos(a) * 13.4, math.sin(a) * 13.4, h - 2.8) for a in np.linspace(0, 2 * math.pi, 17)], 2, gd, 'gold', 8, 2); s.gem(C(0, 0, h - 2), 4.6, 20, '#ff9cd8', ax, 6)
    # 女王の姿。傘の下に、顔と腕と水衣の胴がある
    sk = '#e0f0ff'; o = V3(X + 7, 0, z - 41 + p.hit * -8); lean = p.hit * 14 - p.wind * 8 - p.hurt * 8; M = lambda *v: c_at(o[0], o[2], lean, v); c = Clay(.42, 1.6); R0 = (11, 11, 11.6); hd = M(1.4, 0, 15); H = joint(hd, -lean * .5 + p.hurt * 10)
    c.ball(hd, R0, sk); c.limb([M(-1, 0, -8), M(0, 0, 3)], [4.4, 3.2], sk, k=.8); c.ball(M(-2, 0, -11), (6.6, 9, 7), '#8c84e8'); c.limb([M(-2.4, 0, -14), M(-3, 0, -26)], [6.4, 5], '#8c84e8')
    hand = []
    for y in (-1, 1): e = M(5 + p.hit * 9, y * (19 - p.hit * 3), -18 + p.wind * 16 + f(.2) * .8); hn = M(17 + p.hit * 16 - p.wind * 10, y * (23 - p.hit * 9), -12 + p.wind * 24 + f(.3 + y * .1) * 1.4); c.limb([M(-2, y * 8.4, -9), e, hn], [3.6, 2.9, 2.6], [sk, sk], k=.8); hand.append(hn); d = unit(hn - e); [c.rod(hn, hn + d * 5 + V3(0, t * 2, -.6 + p.wind * 2), 1.3, .5, sk, k=.4) for t in (-1, 0, 1)]
    s.clay(c); face(s, H, R0, '#7c4ce0', open_=p.hit * .9 + p.hurt * .4, blink=p.hurt, w=.45, mouth='#e05c9c', lash='#3c3070')
    for i, y in enumerate((-8.4, -5, -1.6, 2, 5.4, 8.6)): v = H(4.6 - abs(y) * .1, y, 9); s.tube([v, H(11 - abs(y) * .38, y * 1.16, 6.4), H(11.4 - abs(y) * .6, y * 1.34, 7.4 - 7 - (abs(y) > 7) * 5)], [3, 2.6, .6], [lt, '#c8ecff'], 'slime', 8, 3)
    for i, a in enumerate(np.linspace(-2.6, 2.6, 11)): # 髪
        v = H(-3 - math.cos(a) * 7.4, math.sin(a) * 10.4, 5); g = f(i * .13) * 2.4; L = 52 - abs(a) * 5; s.tube([v + V3(3, 0, 5), v, v + V3(-5 - p.hit * 5, math.sin(a) * 6, -L * .3), v + V3(-6 + g - p.hit * 10, math.sin(a) * 9, -L * .66), v + V3(-11 - g - p.hit * 16, math.sin(a) * 12, -L)], [2, 4.4, 4.6, 3.4, .4], [md, lt, '#d0ecff'], 'slime', 9, 4)
    for y in (-1, 1): s.cards(np.array([H(-1, y * 10.6, 2)] * 3), np.tile((.3, -1, .2), (3, 1)), np.array([(-.6, y, .9), (-.8, y, .2), (-.6, y * .9, -.5)]), [13, 12, 9], 2.6, np.array([rgb(v) for v in (pk, '#ffd0ec', pk)]), 'skin', shape='feather')
    s.ball(M(4.6, 0, -8), 2.8, gd, 'gem', 10); s.tube([M(1, -8, -5.4), M(4.8, -4, -7.6), M(5.4, 0, -8.4), M(4.8, 4, -7.6), M(1, 8, -5.4)], 1.1, gd, 'gold', 7, 3)
    # 水衣（口腕）と長い触手
    cs = ['#8c84e8', '#c8b0f8', '#ffc4ec', fm]
    for j in range(13):
        a = j / 13 * 2 * math.pi + .2; r = 7 + (j % 2) * 2; t = lambda u: M(-3 + math.cos(a) * (r + u * 15) + f(u * .7 + j * .17) * 3 * u - u * u * 6 + p.hit * -10 * u, math.sin(a) * (r + u * 14), -17 - u * (44 + (j * 5 % 4) * 3)); s.tube([t(u) for u in np.linspace(0, 1, 7)], [3.4, 5.4, 6.6, 6.4, 5.4, 3.8, .5], cs[:3] if j % 2 else cs[1:], 'slime', 10, 4)
    for j in range(12):
        a = -2.9 + j * .5; L = 88 + (j * 7) % 9
        if abs(a + .8) < .72: continue # 顔の前には垂らさない
        r = w * .84; k = p.hit * (30 if j % 3 == 0 else 14); t = lambda u: C(math.cos(a) * r * (1 - u * .12) + f(u * 1.1 + j * .31) * 5 * u + k * u * u - p.wind * 6 * u * u, math.sin(a) * r * .9, -4 - L * u * (1 - p.hit * .22 * (j % 3 == 0))); s.tube([t(u) for u in np.linspace(0, 1, 9)], [1.6, 1.5, 1.4, 1.3, 1.2, 1.1, 1, .9, .3], [md, lt, '#c8f8ff'], 'slime', 7, 4); [s.ball(t(u), 2, '#aef4ff', 'glow', 8) for u in (.62, .99)]
    for i, hn in enumerate(hand): s.ball(hn + V3(5, 0, 5), 4.6 + p.wind * 2.4, '#7cf0ff', 'gem', 14); s.ball(hn + V3(6.6, -1.6, 6.8), 1.6, '#ffffff', 'glow', 8)
    s.mark('head', hd); s.mark('mouth', hand[0] + V3(6, 0, 4)); s.mark('heart', M(4, 0, -8))
