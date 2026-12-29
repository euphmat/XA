# 地下1〜5階　翠の回廊の敵（追加分）
import math
import numpy as np
from kit3 import *
from clay import Clay
from foe import foe
from parts import *
from frame import *
LEAF = ('#23502c', '#3f8238', '#7cb848', '#c4e070')

@foe(64, fit=True, foot=8, turn=-32, tilt=20, cx=2)
def vinesnake(s, p):
    """蔦蛇。若葉の茂る蔦が絡み付いた、黄緑の蛇"""
    B = p.b * .6; X = -3 - p.wind * 2 + p.hit * 2 - p.hurt * 3; md, dk, bl = '#7a9c34', '#3f6a30', '#f0e4a4'; c = Clay(.34, .5)
    hd = V3(X + 15 + p.hit * 9 - p.wind * 6 - p.hurt * 4, 0, 31 + B - p.hit * 10 + p.wind * 4 + p.hurt * 2); w = p.wave(.2) * .8
    body = coil((X, 0), 16, 11.5, 4.2, 6.4, -2.2, 1.05, 12) + coil((X, 0), 11, 7, 11, 14, -1.9, .72, 8); neck = [V3(X - 4, 2, 18), V3(X + 1 - p.wind * 3, 1, 24 + B * .5 - p.hit * 4), hd - V3(5.4, 0, 2.4 - p.hit * 1.4)]
    P = body + neck + [hd - V3(1, 0, .2)]; r = [1.2, 2.6, 3.6] + [4.4] * 9 + [4.3] * 8 + [4.1, 3.7, 3.3, 3.6]; Q = np.concatenate([np.array(c.limb(P[a:b], r[a:b], md, sub=3, group=g))[:None if g > 1 else -1] for a, b, g in ((0, 13, 0), (12, 21, 1), (20, 24, 2))])
    c.limb([q + V3(1.3, 0, -1.2) for q in neck] + [hd + V3(-1, 0, -1.4)], [3, 2.9, 2.6, 2.4], bl, k=.3, group=2)
    up = 4 + p.hit * 14 + p.wind * 6; H = joint(hd, up); J = joint(hd + V3(0, 0, -1.4), -8 - p.hit * 34 - p.wind * 8 - p.hurt * 14); c.ball(hd, (5.2, 5, 3.9), md, k=.8, group=2); c.rod(H(2, 0, -.2), H(8.6, 0, -.8), 3.5, 2.1, md, k=1, group=2); c.rod(J(1, 0, -.6), J(8, 0, -.4), 2.5, 1.4, bl, k=.3, group=2); c.rod(J(1.4, 0, .5), J(7.4, 0, .5), 1.5, .9, '#c83c58', k=.1, group=2); u = along(Q)
    def skin(v, n, q): a = np.abs(u(v) % 7.6 - 3.8); r = np.where((a < 1.5)[:, None], col(dk), np.where((a < 2.1)[:, None], col('#b8d450'), q)); return np.where(same(q, md) & (n[:, 2] > -.5)[:, None], r, q)
    k = s.clay(c, tint=skin)
    for y in (-1, 1): eye(s, H(2.8, y * 3.9, 1.5), 1.6, '#ff8a3c', side=y, size=.44); s.tube([H(-1, y * 3.2, 2.8), H(-3.6, y * 4.4, 4.8), H(-7, y * 5, 5)], [1.2, .9, .2], '#a87c48', 'horn', 7, 3)
    spikes(s, [H(x, y * 1.7, -2) for x in (7.8, 5.6) for y in (-1, 1)], (.05, 0, -1), 3 * (.6 + p.hit * .5), .62, '#fff8e4')
    if not p.hurt: s.tube([J(7, 0, .9), J(10.6, 0, .8 + w * .4), J(12.6, 1.2, 1.8), ], [.5, .42, .15], '#ff5a78', 'slime', 5, 3)
    # 体に絡む蔦と若葉
    R = np.random.RandomState(6); i = np.arange(6, len(Q) - 5, 3); s.cards(Q[i] + V3(0, 0, 3.4), np.tile((.1, -.7, .7), (len(i), 1)), np.stack([R.uniform(-1, .6, len(i)), R.uniform(-1, -.1, len(i)), R.uniform(.3, 1, len(i))], 1), 6, 2.3, np.array([rgb(LEAF[1 + j % 3]) for j in range(len(i))]), droop=.25)
    s.cards(np.array([H(-3, 0, 3.2)] * 4), np.tile((.5, -.7, .5), (4, 1)), np.array([(-.9, -.7, .8), (-.7, .6, .9), (-1, -.1, 1.1), (-1, -.9, .2)]), 7, 2.4, np.array([rgb(q) for q in ('#7cb848', '#3f8238', '#c4e070', '#5a9c3c')])); blossom(s, H(-3.4, -2.8, 3.6), 3, (.3, -.8, .7), '#fff0f6', n=5)
    t = Q[0]; s.cards(np.array([t] * 3), np.tile((0, -.6, 1.), (3, 1)), np.array([(-.6, -1, .5), (.4, -1, .6), (-1, -.3, .9)]), 5.4, 2, '#c4e070')
    s.mark('head', hd); s.mark('mouth', H(9, 0, -2))

@foe(80, fit=True, foot=5, turn=-34, tilt=11, cx=3)
def mantis(s, p):
    """青鎌の蟷螂。若葉の腹と、青く光る2本の大鎌を持つ蟷螂"""
    B = p.b * .6; X = -5 - p.wind * 3 + p.hit * 5 - p.hurt * 3; md, dk, lt, bu, ed = '#58a83c', '#2c6a38', '#a8dc60', '#2c78d8', '#b4f0ff'; c = Clay(.32, .6)
    th = V3(X + 9 + p.hit * 3 - p.wind * 2, 0, 38 + B - p.hit * 3); ws = V3(X, 0, 19 + B * .5); hd = th + V3(2.4 + p.hit * 2, 0, 7.4 - p.hit * 1.5)
    c.limb([ws, (X + 3.4, 0, 27 + B), th], [3.2, 2.5, 3.4], md); c.limb([ws, (X - 7, 0, 18.4 + B * .4), (X - 16, 0, 14 + p.wave(.1) * .8), (X - 22, 0, 9 + p.wave(.1) * 1.4)], [3.4, 5.2, 4.6, .8], lt, group=1)
    c.ball(hd, (3, 4.9, 3), md, group=2); c.rod(hd + (.4, 0, -.6), hd + (3, 0, -4.4), 2.4, .9, md, group=2)
    k = s.clay(c, tint=lambda v, n, q: np.where(same(q, lt) & (np.abs((v[:, 0] * .9 - v[:, 2] * .4) % 4.4 - 2.2) < .5)[:, None], col('#6cb848'), q))
    for y in (-1, 1):
        # 背の翅
        f = p.wind * 26 + p.hit * 10; U = V3(-math.cos(math.radians(16 - f)), y * .16, -math.sin(math.radians(16 - f))); W = V3(.1, y * .74, .6); panel(s, [(0, -1), (4, 4), (12, 5.6), (21, 4), (26, 0), (20, -2.4), (9, -2.4)], plane(ws + (1, y * 1.4, 5), U, W), paintby(md, (lambda u, v: np.abs((v + .1 * u) % 2.6 - 1.3) < .22, dk), (lambda u, v: v > 3.4 - .0 * u, lt)), 'skin', res=.36)
        # 目と触角
        s.ball(hd + (.8, y * 4.3, 1.2), 2.3, '#ffd23c', 'eye', 12, (1, .9, 1.2)); s.ball(hd + (2.3, y * 4.5 - .5, 1.3), .85, '#3a1c30', 'dark', 8); s.tube([hd + (1, y * 1.4, 2.4), hd + (5, y * 3.4, 8 + p.b * .5), hd + (3.6, y * 6.4, 13 + p.b)], [.5, .4, .25], dk, 'horn', 5, 4)
        # 歩脚
        for i, (x, a) in enumerate(((2, 9), (-2, -8))): w = p.wave(i * .3 + (y > 0) * .5) * .4; h = ws + V3(x, y * 2.2, -1); f = V3(X * .5 + x + a - 2, y * 12.6, .6); m = V3((h[0] + f[0]) / 2 + a * .24, y * 10, 21 + w); s.tube([h, m], [1.4, .95], md, 'shell', 7, 3); s.tube([m, f * .5 + m * .5 + (a * .06, 0, 0), f], [1.05, .75, .35], dk, 'shell', 7, 3)
        # 大鎌。手前の鎌を大きく振るう
        q = (p.wind, p.hit) if y < 0 else (p.wind * .7, p.hit * .55); sh = th + V3(1, y * 3, -.6); el = sh + V3(3 - q[0] * 6 + q[1] * 5, y * 4.6, -7 + q[0] * 9 + q[1] * 4 + B * .3); a = math.radians(76 + q[0] * 22 - q[1] * 74 + p.wave(.3 + y * .1) * 3); D = V3(math.cos(a), y * .10, math.sin(a)); wr = el + D * 12.6
        s.tube([sh, el], [1.7, 1.5], md, 'shell', 8, 3); s.tube([el, el * .5 + wr * .5 + V3(-.6, 0, .4), wr], [1.7, 2.3, 1.4], ['#58a83c', '#2c78d8'], 'shell', 9, 4)
        N = V3(D[2], 0, -D[0]); e0 = wr - D * .6; bl = [(0, 1.5), (4.4, 4.3), (10, 4.6), (16.4, .8), (21, -7), (16.6, -4), (11, -.9), (5, -.8), (0, -1.5)] # 刃。u は前、v は背の側
        P = [e0 + N * u + D * v for u, v in bl]; s.slab(P[:5] + P[5:], .9, bu, 'gem', n=(0, -1, 0), bevel=.16, edge=1.2); s.tube([e0 + N * u + D * v for u, v in ((3.6, -1.2), (10.8, -1.5), (16.4, -4.4), (20.8, -7.4))], [.5, .8, .7, .2], ed, 'glow', 6, 4); spikes(s, [el + D * t + N * 1.6 for t in (3.6, 6.6, 9.6)], N * .9 - D * .3, 2.4, .6, ed, 'horn')
    s.mark('head', hd); s.mark('mouth', th + V3(10, -6, 4))

@foe(80, fit=True, foot=7, turn=-30, tilt=12, cx=5)
def boar(s, p):
    """根牙の猪。木の根の牙を持ち、背に茸と苔を生やした猪"""
    B = p.b * .4; X = -3 - p.wind * 4 + p.hit * 6 - p.hurt * 3; low = p.wind * 4 + p.hit * 2; z = 19 + B; md, dk, lt, rt = '#7a5440', '#402a34', '#b08660', '#c89858'; c = Clay(.38, 2)
    c.ball((X + 5, 0, z + 2.4 - low * .4), (10.4, 8.4, 10), md); c.ball((X - 7, 0, z), (10, 7.8, 8.6), md); hd = V3(X + 17 + p.hit * 2, 0, z + 1.4 - low + p.hurt * 3); u = -20 - p.wind * 10 + p.hit * 20 + p.hurt * 12; H = joint(hd, u)
    c.rod((X + 9, 0, z + 2 - low * .4), hd, 8.4, 6.6, md); c.ball(hd, (6.4, 6.4, 6.4), md); c.rod(H(3, 0, -.4), H(11.4, 0, -.8), 4.4, 3, md, k=1.6); c.ball(H(12.8, 0, -.6), (1.5, 3.1, 2.7), '#d88c84', k=.3); c.rod(H(2, 0, -4), H(9.4, 0, -4.4 - p.hit), 2.6, 1.6, dk, k=.8)
    for y in (-1, 1):
        c.ball(H(14, y * 1.2, -.6), (.7, .7, .9), '#5a2834', k=.1); c.rod(H(-2, y * 4, 4.6), H(-5.6 - p.wind * 2, y * 6.6, 10), 2.6, .4, dk, k=.7, flat=((1, 0, .4), .55))
        st = (p.hit * 6 if y < 0 else -p.hit * 2) - p.wind * 3 * (y < 0); f = X + 8 + y * 1.4; c.limb([(f, y * 5.4, z - 4), (f + .6 + st * .4, y * 6.4, 8.6), (f + st, y * 6.6, 3)], [5, 2.8, 2.2], [md, dk]); c.rod((f + st + .2, y * 6.6, 3), (f + st + 1.4, y * 6.6, .9), 2.1, 2.4, '#2a2030', k=.3)
        r = X - 11 - y * 1.6 + p.hit * -2; c.limb([(r, y * 5, z - 3), (r + 2, y * 6.4, 9.6), (r - 1.6, y * 6.6, 3)], [6, 3.2, 2.1], [md, dk]); c.rod((r - 1.4, y * 6.6, 3), (r - .2, y * 6.6, .9), 2.1, 2.4, '#2a2030', k=.3)
    k = s.clay(c, tint=lambda v, n, q: np.where(same(q, md), shade(v, 6, 32, ('#4a3038', '#66443c', '#805844', '#986c50'), .10, .3), q))
    w = p.wave(.1) * 1.4; s.tube([(X - 16, 0, z + 2), (X - 20, w * .5, z + 3), (X - 21.4, w, z - 1.4)], [1.3, 1, .7], dk, 'fur', 6, 4); s.tufts(np.array([(X - 21.4, w, z - 1.2)] * 5), np.array([(-1, a, .1) for a in (-1, -.5, 0, .5, 1)], float), (-.1, 0, -1), 4, 1, lt)
    fur(s, k, 130, lambda v, n: (v[:, 2] > z - 2) * (np.abs(n[:, 1]) > .2) * (v[:, 0] < X + 14) * (v[:, 0] > X - 15), (-1, 0, -.7), 4.4, 1.4, lift=.2)
    fur(s, k, 60, lambda v, n: (n[:, 2] > .6) * (v[:, 0] < X + 14) * (v[:, 2] > z + 5), (-.6, 0, 1), 6, 1.5, dk, lift=.8); fur(s, k, 26, lambda v, n: (v[:, 0] > X + 9) * (v[:, 0] < X + 16) * (v[:, 2] < z) * (v[:, 2] > z - 8) * (np.abs(v[:, 1]) < 5) * (n[:, 0] > .3), (-.4, 0, -1), 4.4, 1.5, lt, lift=.3)
    moss(s, k, 150, lambda v, n: (n[:, 2] > .4) * (v[:, 0] < X + 6) * (v[:, 2] > z + 2) * (fbm3(v * .25, 7) > .42), LEAF, 3, 1.4)
    for y in (-1, 1): # 根の牙と目
        s.tube([H(5, y * 4, -3.6), H(8, y * 7.4, -4.6), H(14, y * 9, -2.6), H(18.4, y * 8, 3), H(17, y * 6.8, 8.6)], [2.4, 2.5, 2.1, 1.5, .25], [rt, rt, '#e8c888', '#fff0c8'], 'horn', 9, 5); s.tube([H(11.6, y * 8.6, -3.6), H(15, y * 11.6, -5), H(18.6, y * 12.4, -2.4)], [1.5, 1, .2], [rt, '#f4deaa'], 'horn', 7, 4); s.tube([H(7.6, y * 7.4, -4.6), H(8.6, y * 9.6, -8.4)], [1.3, .25], rt, 'horn', 7, 2)
        eye(s, H(3.8, y * 5.2, 2.6), 1.35, '#ff7a30', side=y); s.tube([H(2, y * 5.6, 4.8), H(6.4, y * 4.4, 3.4)], [1.1, .7], dk, 'fur', 6, 2)
    for x, y, h, r in ((-8, -4.6, 8.6, 3.8), (-3, -5.6, 9.6, 2.9), (-11, -1, 8.8, 2.7), (2, -4, 11.4, 2.2)): # 茸
        o = V3(X + x, y, z + h - 1.6); s.tube([o, o + V3(-.4, -.4, r * .9)], [r * .36, r * .30], '#f4e6c4', 'bone', 8, 2); s.lathe([(0, r * .62, '#e8583c'), (r * .55, r * .5, '#e8583c'), (r, 0, '#c43c34'), (r * .8, -.3, '#f8e0c0'), (0, -.3, '#f8e0c0')], '#e8583c', 'leaf', o + V3(-.4, -.4, r * .9), (-.1, -.2, 1), 16); [s.ball(o + V3(-.4 + math.cos(a) * r * .5, -.5 - r * .45, r * .9 + r * .38 + math.sin(a) * .2 * r), r * .17, '#fff4d8', 'eye', 8) for a in (.3, 2.6)]
    if p.hit: [s.ball((X - 14 - i * 5, -4 + i * 3, 2 + i * 1.4), 2.6 - i * .5, '#c8b48c', 'soft' if 0 else 'cloth', 8) for i in range(3)]
    s.mark('head', hd); s.mark('mouth', H(17, 0, 0))

@foe(62, fit=True, foot=5, turn=-52, tilt=9)
def kodama(s, p):
    """木霊。若木の体に洞の瞳を持ち、光る木の実を抱く小さな精霊"""
    B = p.b * .7; X = -p.wind * 2 + p.hit * 3 - p.hurt * 2; z = 11 + B * .4 + p.hit * 2; tl = p.wave(.1) * 3 - p.wind * 8 + p.hit * 8; wh, sh, bk = '#eaf0cc', '#b4c890', '#8a6a48'; c = Clay(.3, 1); M = lambda *q: c_at(X, z, tl, q)
    c.push((X, 0, z), ry=tl); c.ball((0, 0, 0), (4.8, 5.4, 6), sh); c.ball((-.4, 0, 15.6), (9.4, 11, 10), wh, group=1)
    for y in (-1, 1):
        c.ball((8.2, y * 4.4, 15.4), (3, 2.7, 3.5 - p.hurt * 1.6), '#243828', cut=True, k=.3, group=1); c.limb([(0, y * 3, -3.4), (.6, y * 3.6, -7), (1.6, y * 4, -9.6)], [2.4, 2, 2.2], sh)
        a = p.wind * 4 + p.hit * 2.4; c.limb([(1, y * 4.6, 3), (3.4, y * 7.6, .6 + a * .7), (6.6 + p.hit * 5, y * (4 + a * .3), 2 + a * 1.2)], [1.9, 1.6, 1.8], sh, group=2)
    c.ball((9, 0, 10.4), (2, 1.5 + p.hit * .6, .9 + p.hit * 1.3), '#243828', cut=True, k=.2, group=1); c.pop()
    k = s.clay(c, tint=lambda v, n, q: np.where((same(q, wh)[:, 0] & (np.abs((np.hypot(v[:, 1] - 2, (v[:, 2] - z - 17) * 1.1)) % 5 - 2.5) < .34) & (n[:, 0] < .5))[:, None], col('#c0cc94'), np.where((same(q, wh)[:, 0] & (v[:, 2] > z + 22 + np.sin(v[:, 1] * .9) * 1.4))[:, None], col('#8cc85c'), q)))
    for y in (-1, 1): s.ball(M(7.2, y * 4.2, 15), 1.3 - p.hurt * .5, '#b8ff8c', 'eye', 10); s.ball(M(7, y * 7.6, 11.4), 1.4, '#ffb0a0', 'eye', 8, (.6, 1, .7)) # 瞳の光と頬
    # 頭の若木
    br = [bk, '#b08c5c']; T = M(-1, 0, 25); w = p.wave(.25) * 1.2; s.tube([M(-1, 0, 23.6), T + V3(-.4, w * .3, 3.4), T + V3(.4, w, 7.6)], [1.7, 1.3, .8], br, 'wood', 7, 4)
    for q, d, L in ((T + V3(.4, w, 7), (.5, 1, .9), 8), (T + V3(.4, w, 7), (.3, -1, 1), 9), (T + V3(.4, w, 7.4), (-.2, .1, 1.2), 7.4), (T + V3(-.2, w * .3, 3.6), (.6, -1, .3), 6)): s.cards(np.array([q]), np.array([(.9, -.2, .6)]), np.array([d]), L, L * .36, '#8cd058' if d[1] < 0 else '#58a848', droop=.2)
    A = np.linspace(0, 2 * math.pi, 14, endpoint=False); s.cards(np.array([M(-1 + math.cos(a) * 6.4, math.sin(a) * 7.6, 22.4) for a in A]), np.tile((.2, 0, 1), (14, 1)), np.array([(math.cos(a), math.sin(a), -.2) for a in A]), 5.6, 2, np.array([rgb(LEAF[1 + i % 3]) for i in range(14)]), droop=.3)
    A = np.linspace(0, 2 * math.pi, 9, endpoint=False); s.cards(np.array([M(math.cos(a) * 4, math.sin(a) * 4.6, 2) for a in A]), np.array([(math.cos(a), math.sin(a), .4) for a in A]), np.array([(math.cos(a) * .5, math.sin(a) * .5, -1) for a in A]), 8, 2.5, np.array([rgb(LEAF[1 + i % 2]) for i in range(9)])) # 葉の腰巻き
    q = M(8.4 + p.hit * 7, 0, 3 + p.wind * 5 + p.hit * 4); s.ball(q, 3.1 + p.wind * .5 + p.hit * .5, '#ffb83c', 'gem', 14); s.ball(q + V3(1.6, -.8, 1.2), 1.1, '#fff4b0', 'eye', 8); s.cards(np.array([q + V3(0, 0, 2.6)] * 2), np.tile((.6, 0, 1), (2, 1)), np.array([(.2, -1, .5), (.2, 1, .6)]), 3.6, 1.4, '#58a848')
    for i, (y, x, h) in enumerate(((-15, 0, 9), (14, 2, 22), (-13, 0, 26))): s.ball(V3(X + x, y, h + p.wave(i * .33) * 1.6), 1.1, '#d8ff9c', 'glow', 8) # 漂う光
    s.mark('head', M(0, 0, 15.6))

@foe(144, fit=True, foot=12, turn=-36, tilt=12, cx=-3, zoom=1.2)
def hornet(s, p):
    """翡翠の女王蜂。金の冠と、花の襟、翡翠色の縞を持つ巨大な蜂"""
    X = -p.wind * 7 + p.hit * 7 - p.hurt * 5; z = 41 + p.b * 1.8 - p.hit * 3; dk, gr, gd, cr = '#1a3c3a', '#1f9a6c', '#f0b434', '#fff0b8'; c = Clay(.46, 1.2); a = 8 + p.wind * 14 - p.hit * 30
    c.ball((X, 0, z), (9.6, 9, 9), dk, mat='shell'); hd = V3(X + 12, 0, z + 9 + p.hurt * 2 - p.wind * 2); c.ball(hd, (6.6, 8.4, 7), gr, mat='shell', group=1); c.rod(hd + (2, 0, -3), hd + (6, 0, -7.4), 4, 2, gd, mat='shell', group=1)
    # 腹。攻撃では、針を前へ突き出す
    A = lambda t: math.radians(202 + a + t * (38 + p.hit * 92 - p.wind * 20)); P = [V3(X - 6, 0, z - 3)]; [P.append(P[-1] + V3(math.cos(A(i / 6)), 0, math.sin(A(i / 6))) * 6.4) for i in range(7)]; R_ = [5, 8.4, 11, 11.4, 10, 7.6, 4.6, 1.4]; Q = np.array(c.limb(P, R_, gd, mat='shell', group=2, sub=4)); u = along(Q)
    k = s.clay(c, tint=lambda v, n, q: np.where(same(q, gd) & (v[:, 0] < X + 60)[:, None] & (np.abs(u(v) % 9 - 4.5) < 2.3)[:, None] & ((v[:, 2] - hd[2] < -12) | (v[:, 0] < X - 3))[:, None], np.where((np.abs(u(v) % 9 - 4.5) < 1.7)[:, None], col(gr), col(dk)), q))
    d = unit(P[-1] - P[-2]); s.tube([P[-1] - d * 1, P[-1] + d * 6, P[-1] + d * (13 + p.hit * 4)], [2, 1.5, .1], ['#1f9a6c', '#8cffc8', '#e8fff4'], 'gem', 9, 3)
    fur(s, k, 150, lambda v, n: np.hypot(v[:, 0] - X, v[:, 2] - z) < 10.5, (-.5, 0, -.5), 4.6, 1.5, cr, lift=.8)
    AA = np.arange(18) / 18 * 2 * math.pi; rr = unit(V3(.8, 0, .6)); e2 = V3(-.6, 0, .8) # 花の襟
    for j, (L, o, q) in enumerate(((11.6, 4.6, '#f4a8c8'), (8.4, 6.4, '#ffe0ec'))): D = np.array([V3(0, 1, 0) * math.cos(t + j * .17) + e2 * math.sin(t + j * .17) for t in AA]); s.cards(V3(X, 0, z) + rr * o + D * 5.6, np.tile(rr + (0, 0, .2), (18, 1)), D - rr * .35, L, 2.9, q, droop=.08)
    for y in (-1, 1):
        s.ball(hd + (1.4, y * 6.4, 1.6), 3.9, '#d83c50', 'gem', 14, (1, .8, 1.25)); s.ball(hd + (3.4, y * 7.8, 3.4), 1.1, '#ffd8d8', 'eye', 8); s.tube([hd + (3, y * 2.6, 5.4), hd + (9, y * 5.4, 11 + p.b), hd + (15, y * 7.4, 9 + p.b)], [1.1, .9, .5], dk, 'horn', 7, 4); s.tube([hd + (5, y * 2.4, -6), hd + (9.4, y * 3.4, -8.4), hd + (10.4, y * 1, -12 - p.hit * 1.4)], [1.7, 1.3, .2], dk, 'horn', 7, 3)
        for i, (x, ax) in enumerate(((5, 11), (0, 5), (-4, -3))): w = p.wave(i * .3 + (y > 0) * .4) * .8; h = V3(X + x, y * 6, z - 5); m = h + V3(ax * .5 + 2, y * 8, -4 + w); f = m + V3(ax * .3 - 1 + p.hit * 6, -y * 2.4, -13 + p.hit * 5); s.tube([h, m], [2, 1.5], dk, 'shell', 8, 3); s.tube([m, m * .5 + f * .5 + (1.4, 0, 0), f], [1.6, 1.8, .4], [gd, dk], 'shell', 8, 3)
        fl = math.radians(12 + 22 * p.wave(.1, 3) + p.wind * 14 - p.hit * 16) # 翅
        for o, poly, da in ((V3(X - 1, y * 5, z + 7), [(0, -2), (8, 4), (22, 9.6), (33, 10), (38, 5), (33, -2), (20, -4.6), (6, -3.6)], 0), (V3(X - 5, y * 5, z + 5), [(0, -1.4), (8, 2), (20, 4.4), (28, 2), (24, -4), (12, -5), (4, -3)], -.5)):
            U = V3(-.58, y * math.cos(fl + da) * .8, math.sin(fl + da) + .34); vein = lambda u, v: (np.abs((v + u * .06) % 4.4 - 2.2) < .3) | (np.abs((u + v * .8) % 9 - 4.5) < .36); panel(s, poly, plane(o, U, (.4, 0, .75)), paintby('#d4f4e4', (vein, '#58b494'), (lambda u, v: u > 30 + v * .4, '#7cd8b0'), (lambda u, v: np.hypot(u, v) < 6, '#58b494')), 'skin', res=.5)
    for i, y in enumerate((-4.6, -1.6, 1.6, 4.6)): s.gem(hd + V3(-.6, y, 5.6), 1.5, 8.4 - abs(y) * .6, gd if i % 3 else '#ffd860', (-.1, y * .08, 1), 5, 'gold') # 冠
    s.ball(hd + V3(3.4, 0, 6.6), 1.7, '#7cffc8', 'gem', 10, (1, 1, 1.2)); s.tube([hd + V3(3.6 * math.cos(t) - .4, 5.6 * math.sin(t), 6) for t in np.linspace(0, 2 * math.pi, 9)], 1.1, gd, 'gold', 7, 3)
    s.mark('head', hd); s.mark('mouth', P[-1] + d * 10)

@foe(116, fit=True, foot=9, turn=-38, tilt=12, cx=1)
def ape(s, p):
    """苔背の大猿。背に苔の丘と若木を載せ、拳を突いて構える大猿"""
    B = p.b * .8; X = -4 - p.wind * 5 + p.hit * 7 - p.hurt * 5; ln = p.hit * 14 - p.wind * 16 - p.hurt * 8; md, dk, lt, sk = '#5f6f6a', '#333f48', '#93a596', '#c89a7c'; c = Clay(.48, 2.4); M = lambda *q: c_at(X - 10, 18, ln, (q[0] + 10, q[1], q[2] - 18))
    c.push((X - 10, 0, 18), ry=ln); c.ball((0, 0, 3), (13, 14, 13), md); c.ball((9, 0, 19 + B), (16, 15, 15), md); c.ball((15, 0, 29 + B), (13, 17.4, 12), md); c.ball((22, 0, 20 + B), (7, 11.4, 9.4), lt, k=1.4); c.pop()
    hd = M(21 + p.hit * 2, 0, 57 + B - p.wind * -2); H = joint(hd, -6 + p.wind * 14 - p.hit * 4); c.ball(hd, (9, 9, 9), md); c.ball(H(-1, 0, 6.4), (6.4, 6, 5.4), md); c.ball(H(5.4, 0, .4), (5, 6.6, 5.6), sk, k=.8); c.box(H(6.4, 0, 4), (4.4, 7, 1.9), dk, r=1.6, k=1, mat='skin'); c.ball(H(8.8, 0, -4), (4.8, 5.8, 4), sk, k=1.2)
    o = .6 + p.hit * 2.4 + p.wind * 2.2 + p.hurt; c.box(H(13, 0, -5.4), (3.4, 4.4, o), '#401c2c', r=.6, cut=True, k=.3); c.ball(H(10.4, 0, -1), (1.3, 2.4, 1.2), '#8a5a50', k=.4)
    for y in (-1, 1):
        c.ball(H(-.6, y * 9, .6), (1.6, 1.8, 2.8), sk, k=.4); c.limb([M(-13, y * 9, 16), M(-4, y * 15, 13), (X - 9, y * 15, 5)], [10, 7.6, 5], [md, dk]); c.ball((X - 5.4, y * 15, 3), (7, 5, 3), dk)
        if y < 0: sh, el, fs = M(14, -16, 46 + B), M(15 + p.hit * 8 - p.wind * 10, -25, 28 + p.wind * 30 + p.hit * 9), V3(X + 25 + p.hit * 14 - p.wind * 26, -23, 8 + p.wind * 66 + p.hit * 4)
        else: sh, el, fs = M(14, 16, 46 + B), M(20 - p.wind * 8 + p.hit * 4, 24, 30 + p.wind * 26), V3(X + 27 + p.hit * 9 - p.wind * 22, 20, 8 + p.wind * 58)
        c.limb([sh, el, fs], [9.4, 7.8, 6.8], [md, dk], group=1 + (y > 0)); c.ball(fs, (7.4, 7, 6.8), dk, group=1 + (y > 0)); d = unit(fs - el)
        for t in (-1.5, -.5, .5, 1.5): c.ball(fs + d * 2.6 + V3(3.6 * (1 - p.wind), t * 3.2, -1.6 + p.wind * 3), (3.4, 1.9, 3), '#59616a', k=.5, group=1 + (y > 0))
        c.ring(el * .42 + fs * .58, 6.9, 1.2, '#7a9c44', group=3 + (y > 0), rz=0, ry=math.degrees(math.atan2(d[0], d[2]))) # 腕に巻いた蔦
    k = s.clay(c, tint=lambda v, n, q: np.where(same(q, md), shade(v, 4, 66, ('#38464e', '#4c5e60', '#627672', '#7c9086'), .10, .16), q))
    fur(s, k, 330, lambda v, n: (v[:, 2] > 9) * (np.abs(n[:, 1]) + np.abs(n[:, 0]) > .5) * (np.hypot(v[:, 0] - hd[0] - 6, v[:, 2] - hd[2]) > 8.6) * (np.abs(v - H(5, 0, -2)).sum(1) > 12), (-.3, 0, -1), 6.4, 1.9, lift=.2)
    fur(s, k, 70, lambda v, n: (v[:, 2] < hd[2] - 5) * (v[:, 2] > hd[2] - 15) * (v[:, 0] > X + 4) * (n[:, 0] > -.2) * (np.abs(v[:, 1]) < 12), (.1, 0, -1), 6, 1.9, '#b8c4a8', lift=.3)
    moss(s, k, 520, lambda v, n: (n[:, 0] < .35) * (n[:, 2] > -.1) * (v[:, 2] > 24) * (v[:, 0] < X + 14) * (np.abs(v[:, 1]) < 17) * (fbm3(v * .1, 6) > .30), LEAF, 4.4, 1.9)
    fern = [(-14, -9, 30), (-4, -13, 45), (-18, -3, 24)]
    for i, q in enumerate(fern): o = M(*q); a = np.linspace(-1.1, 1.1, 5); s.cards(np.array([o] * 5), np.tile((-.4, -1, .5), (5, 1)), np.array([(math.sin(t) - .4, -.6, math.cos(t)) for t in a]), 11, 2.2, LEAF[2 if i % 2 else 3], droop=.4)
    T = M(-3, 0, 48); w = p.wave(.2) * 1; b = T + V3(-9 + w * .5, -2, 15); s.tube([T, T + V3(-6, -1, 7), b, b + V3(1 + w, 0, 8)], [2.6, 2.1, 1.6, .5], ['#5a4038', '#94704c'], 'wood', 8, 4); s.tube([b + V3(0, 0, -3), b + V3(7, -2, 3)], [1.3, .5], '#94704c', 'wood', 7, 3)
    for q, r in ((b + V3(w, 0, 9), 8), (b + V3(7 + w, -2, 5), 5.4), (b + V3(-7 + w, 0, 4), 5.4)): s.clump(q, (r, r * .8, r * .66), int(r * 6), 5.6, LEAF, droop=.2)
    for y in (-1, 1): eye(s, H(9.4, y * 3.5, 1.9), 1.5, '#ffd23c', side=y); spikes(s, [H(12.2, y * 2.8, -7 + p.hit * -1.2 - p.wind)], (.15, 0, 1), 3.6, 1, '#fff4dc'); spikes(s, [H(12.6, y * 1.5, -3.8)], (.1, 0, -1), 2, .7, '#fff4dc')
    for q in ((-9, -13.6, 36), (2, -15.8, 52)): blossom(s, M(*q), 3, (-.2, -.9, .5), '#fff0c0')
    s.mark('head', hd); s.mark('mouth', H(14, 0, -5))

@foe(120, fit=True, foot=12, turn=-32, tilt=18)
def amphis(s, p):
    """双頭の蔦大蛇。緑の頭は毒を、赤紫の頭は締め付けを担う、双頭の大蛇"""
    B = p.b * .9; X = -4 - p.wind * 3 + p.hit * 3 - p.hurt * 4; c = Clay(.5, .8); md, dk, m2, d2, bl = '#5f9440', '#2f5c38', '#a04a78', '#5c2850', '#f0e0a0'
    body = coil((X, 0), 30, 23, 8, 11, -2.3, 1.0, 14, .72); top = coil((X, 0), 21, 14, 20, 25, -2.1, .8, 9, .72)
    Q0 = np.array(c.limb(body, [2, 5, 7] + [8.2] * 11, md, sub=3)); Q1 = np.array(c.limb([body[-1]] + top, [8.2] + [8.1] * 9, md, sub=3, group=1)); base = top[-1]
    HD = []
    for i, (y, col1, col2, tip) in enumerate(((-1, md, dk, V3(X + 31 + p.hit * 13 - p.wind * 9 - p.hurt * 5, -11, 49 + B * 1.2 - p.hit * 17 + p.wind * 6)), (1, m2, d2, V3(X + 14 + p.hit * 9 - p.wind * 10 - p.hurt * 6, 11, 72 - B * 1.2 - p.hit * 6 + p.wind * 5)))):
        w = p.wave(.15 + i * .4) * 1.6; o = V3(X - 6, y * 4, 28); P = [base * .3 + o * .7 - (0, 0, 5), o + V3(-7 - p.wind * 3, y * 5, 9), V3(X - 5 - p.wind * 4 + w + i * -3, y * 11, 45 + i * 12 + B - p.hit * 8), tip - V3(13, 0, 1 - i * 1 - p.hit * 6), tip - V3(2, 0, .6)]
        g = 2 + i; Q = np.array(c.limb(P, [8, 7.6, 7, 6.2, 6.6], col1, group=g, sub=5)); c.limb([q + V3(2.4, 0, -2.2) for q in P[1:]], [5.4, 5, 4.4, 4.4], bl, k=.5, group=g, sub=5); u = along(Q)
        H = joint(tip, 2 + p.hit * 16 + p.wind * 10 + i * -6); J = joint(tip + V3(0, 0, -2.6), -12 - p.hit * 34 - p.wind * 10 - p.hurt * 14 - i * 8 - p.b * 2)
        c.ball(tip, (9.4, 9, 7), col1, group=g, k=1.4); c.rod(H(3, 0, -.4), H(15.4, 0, -1.4), 6.4, 3.8, col1, k=1.8, group=g); c.rod(J(2, 0, -1), J(14.6, 0, -.6), 4.6, 2.6, bl, k=.6, group=g); c.rod(J(3, 0, 1), J(13.4, 0, .9), 2.8, 1.7, '#c03858', k=.2, group=g); HD.append((tip, H, J, col1, col2, y, u, Q, g))
    u0, u1 = along(Q0), along(Q1)
    def skin(v, n, q):
        d0 = np.minimum(np.abs(u0(v) % 13 - 6.5), 99); base_ = same(q, md); near1 = np.hypot(v[:, 0] - X, v[:, 1] / .72) < 40; r = np.where((v[:, 2] < 17)[:, None], np.where((d0 < 2.6)[:, None], col(dk), np.where((d0 < 3.6)[:, None], col('#a4cc58'), q)), q); d1 = np.abs(u1(v) % 13 - 6.5); r = np.where(((v[:, 2] >= 17) & (v[:, 2] < 33))[:, None], np.where((d1 < 2.6)[:, None], col(dk), np.where((d1 < 3.6)[:, None], col('#a4cc58'), q)), r); r = np.where(base_ & (n[:, 2] > -.5)[:, None], r, q)
        for tip, H, J, c1, c2, y, u, Q, g in HD: d = np.abs(u(v) % 12 - 6); m = (v[:, 2] >= 33) & (same(q, c1)[:, 0]); r = np.where(m[:, None], np.where((d < 2.3)[:, None], col(c2), np.where((d < 3.2)[:, None], col('#a4cc58' if y < 0 else '#e088a8'), q)), r)
        return r
    k = s.clay(c, tint=skin); R = np.random.RandomState(4)
    for (tip, H, J, c1, c2, y, u, Q, g), ey in zip(HD, ('#ffc83c', '#8cffd8')):
        for t in (-1, 1): eye(s, H(5, t * 7, 2.8), 2.5, ey, side=t, size=.42); s.tube([H(-1, t * 6, 5), H(-7, t * 8.4, 9), H(-14, t * 9, 9)], [2.3, 1.7, .3], ['#8a6a48', '#e0c48c'], 'horn', 8, 4)
        spikes(s, [H(x, t * (3.4 - (x - 9) * .1), -3.6) for x in (14, 10) for t in (-1, 1)], (.05, 0, -1), 5.4 * (.55 + p.hit * .5 + p.wind * .2), 1.1, '#fff8e4'); spikes(s, [J(13, t * 2, 1) for t in (-1, 1)], (.05, 0, 1), 2.6, .8, '#fff8e4')
        if not p.hurt: s.tube([J(12, 0, 1.8), J(18.4, y * 1, 1.8 + p.wave(.3) * .6), J(22, y * 3, 3.6)], [.9, .75, .25], '#ff5a78', 'slime', 6, 3)
        q = LEAF if y < 0 else ('#5c2850', '#b04a80', '#e87ca4', '#ffc4d4'); A = np.linspace(-1.3, 1.3, 8); s.cards(np.array([H(-5, math.sin(a) * 5, 3) for a in A]), np.tile((.7, -.5, .5), (8, 1)), np.array([(-.75, math.sin(a), math.cos(a) * .9 + .2) for a in A]), 13, 4, np.array([rgb(q[1 + i % 3]) for i in range(8)]), droop=.12) # 頭の葉のえり
        i = np.arange(6, len(Q) - 6, 3); s.cards(Q[i] + V3(-5, 0, 2.4), np.tile((-.3, -.8, .6), (len(i), 1)), np.stack([-1 + 0 * i, R.uniform(-.8, .1, len(i)), R.uniform(.1, 1, len(i))], 1), 8.4, 3, np.array([rgb(q[1 + j % 3]) for j in range(len(i))]), droop=.25)
    for Q, z in ((Q0, 7), (Q1, 6.4)): i = np.arange(8, len(Q) - 2, 4); s.cards(Q[i] + V3(0, 0, z), np.tile((.1, -.6, .8), (len(i), 1)), np.stack([R.uniform(-1, .6, len(i)), R.uniform(-1, -.2, len(i)), R.uniform(.2, .9, len(i))], 1), 9, 3.2, np.array([rgb(LEAF[1 + j % 3]) for j in range(len(i))]), droop=.3)
    for j in (9, 19, 30): blossom(s, Q0[j] + V3(0, -5.4, 6), 4, (0, -.8, .7), ('#ffd8e8', '#fff4d8')[j % 2])
    s.mark('head', HD[1][0] * .4 + HD[0][0] * .6); s.mark('mouth', HD[0][1](16, 0, -3))

@foe(120, fit=True, foot=7, turn=-32, cx=3, zoom=1.12)
def tiger(s, p):
    """翠牙の剣虎。翡翠の長い牙と、背に翡翠の刃を持つ虎"""
    B = p.b * .6; X = -7 - p.wind * 7 + p.hit * 9 - p.hurt * 4; md, dk, lt, jd = '#d8853c', '#2c3c38', '#f8ecd0', '#2fb48c'; low = p.wind * 8; z = 29 + B - p.hit * 1; sz = z + 1 - low + p.hit * 5; c = Clay(.46, 2.2)
    c.ball((X + 13, 0, sz), (11.4, 9.4, 11.6), md); c.ball((X - 3, 0, z - .6 + (sz - z) * .4), (17, 8.2, 9.4), md); c.ball((X - 19, 0, z + .6), (10.6, 9, 10.6), md); c.ball((X, 0, z - 5 + (sz - z) * .4), (17, 6.6, 6), lt, k=1.2)
    hd = V3(X + 30 + p.hit * 5, 0, sz + 8 + B * .5 - low * .1 + p.hurt * 4); H = joint(hd, -4 + p.hit * 10 + p.wind * 4); jo = 12 + p.hit * 34 + p.wind * 8 + p.hurt * 14; J = joint(H(3, 0, -4.4), -jo); c.rod((X + 16, 0, sz + 3), hd - V3(2, 0, 0), 9.4, 8, md); c.ball(hd, (8.4, 8.4, 8), md)
    c.box(H(8, 0, -1.4), (4.8, 4.8, 3.2), lt, r=2.6, k=1.6); c.rod(H(3, 0, 2.6), H(11, 0, 1), 3, 2, md, k=1.2); c.ball(H(12.8, 0, .6), (1.5, 2.2, 1.3), '#b04c58', k=.4); c.rod(J(0, 0, -.6), J(7, 0, -.4), 3.3, 2.5, lt, k=.6); c.rod(J(1, 0, 1), J(6.8, 0, .9), 2.2, 1.6, '#b8304c', k=.1)
    for y in (-1, 1):
        c.ball(H(-2, y * 6.6, 7), (2, 2.9, 3.2), md, k=.8); st = p.hit * 14 * (1 if y < 0 else .5) - p.wind * 3; lf = p.hit * (11 if y < 0 else 5)
        f = X + 15 + y * 2; c.limb([(f, y * 6.6, sz - 4), (f - 1.4 + st * .4, y * 8.6, sz - 15 + low * .7 + lf * .4), (f + st, y * 9, 4.6 + lf)], [7.2, 4.9, 4], md); c.ball((f + 2.6 + st, y * 9, 3 + lf), (5.8, 4.6, 3.2), lt, k=.6); spikes(s, [(f + 7.6 + st, y * 9 + t * 2.4, 2.4 + lf) for t in (-1, 0, 1)], (1, 0, -.6), 3.4, 1, jd, 'gem')
        r = X - 20 - y * 2; c.limb([(r, y * 6.8, z - 2), (r + 5 - p.hit * 4, y * 9, z - 12), (r - 5 - p.hit * 5, y * 9.2, 11), (r - 2.4 - p.hit * 5, y * 9.2, 4)], [9.4, 6.2, 3.3, 3.3], md); c.ball((r + .6 - p.hit * 5, y * 9.2, 3), (5.6, 4.4, 3), lt, k=.6)
    w = p.wave(.1) * 3; T = c.limb([(X - 28, 0, z + 5), (X - 35, w * .4, z + 5), (X - 39, w, z + 14), (X - 34, w * 1.3, z + 24)], [3, 2.7, 2.6, 2.2], md, k=.8); u = along(T)
    def stripes(v, n, q):
        r = shade(v, 6, 50, ('#a85c30', '#c87438', '#dc8c44', '#f0a858'), .08, .16); a = np.sin((v[:, 0] - X) * .62 + np.sin(v[:, 2] * .34) * 1.5 + np.where(v[:, 1] < 0, 0, 1)); w_ = np.clip((v[:, 2] - 13) / 22, 0, 1) * .5 + .12; st = (a > 1 - w_ * 1.05) & (v[:, 0] < hd[0] - 7) & (v[:, 0] > X - 29); leg = (np.abs(v[:, 2] % 6 - 3) < .9) & (v[:, 2] < 20) & (n[:, 0] < .5); tl = (v[:, 0] < X - 29) & (u(v) % 6 < 2.4); h_ = (v[:, 0] > hd[0] - 6) & (v[:, 2] > hd[2] + 2) & (np.abs(np.abs(v[:, 1]) % 3.6 - 1.8) < .6) & (v[:, 0] < hd[0] + 5)
        return np.where(same(q, md), np.where((st | leg | tl | h_)[:, None], col(dk), r), q)
    k = s.clay(c, tint=stripes)
    fur(s, k, 60, lambda v, n: (v[:, 0] > hd[0] - 9) * (v[:, 0] < hd[0] - 1) * (np.abs(n[:, 1]) > .3) * (v[:, 2] > hd[2] - 10), (-1, 0, -.7), 7, 2, lift=.35); fur(s, k, 40, lambda v, n: (v[:, 0] > hd[0] - 10) * (v[:, 0] < hd[0]) * (v[:, 2] < hd[2] - 5) * (v[:, 2] > sz - 9) * (n[:, 0] > -.1), (-.5, 0, -1), 7, 2.2, lt, lift=.3); fur(s, k, 70, lambda v, n: (v[:, 0] < X + 6) * (v[:, 0] > X - 28) * (np.abs(n[:, 1]) > .3) * (v[:, 2] > 17), (-1, 0, -.5), 4.4, 1.4, lift=.12)
    for i in range(8): x = X + 15 - i * 5.2; h = (sz if x > X + 6 else z) + 9.4 - abs(x - X - 13) * .02; s.gem((x, 0, h - 2 + (0 if x > X + 6 else (sz - z) * .2 * (i < 4))), 2 - i * .08, 11 - abs(i - 2) * 1.1, (jd, '#5ce0b4')[i % 2], (-.6, -.06, 1), 5) # 背の刃
    s.clump(np.array(T[-1]) + V3(1, 0, 2), (4, 3, 4), 18, 5, LEAF, droop=.1)
    for y in (-1, 1): # 翡翠の牙、目
        s.tube([H(10, y * 3.9, -1.6), H(11.8, y * 4.4, -7.6), H(10.4, y * 4, -14), H(7.4, y * 3.4, -19)], [2.1, 1.9, 1.3, .15], ['#178468', '#2fb48c', '#8cf0cc', '#e8fff4'], 'gem', 9, 5); eye(s, H(5, y * 5.4, 2.9), 1.7, '#ffe04a', side=y); s.tube([H(2.4, y * 6, 5.6), H(8.4, y * 3.6, 4.2)], [1.3, .8], dk, 'fur', 6, 2); spikes(s, [J(6, y * 2, 1.4)], (.1, 0, 1), 3, .8, '#fff8e8')
        moss(s, k, 24, lambda v, n: (np.abs(v[:, 1] - y * 8) < 3) * (n[:, 2] > .3) * (v[:, 0] > X + 8) * (v[:, 0] < X + 20), LEAF, 4, 1.7)
    s.mark('head', hd); s.mark('mouth', H(12, 0, -5))

@foe(176, fit=True, foot=20, turn=-46, tilt=10, cx=4, colors=64)
def treelord(s, p):
    """翠冠の樹王。金の果実が実る樹冠を戴き、根の外套をまとう、翠の回廊の王"""
    B = p.b * 1.1; X = -8 - p.wind * 5 + p.hit * 8 - p.hurt * 5; ln = p.hit * 8 - p.wind * 7 - p.hurt * 5; bk, dk, lt, gd = '#8a6a4c', '#4a3638', '#b89468', '#f0bc3c'; c = Clay(.62, 3.2); M = lambda *q: c_at(X, 14, ln, q)
    c.push((X, 0, 14), ry=ln); c.limb([(-2, 0, -6), (-2, 0, 8), (-1, 0, 24), (1, 0, 42 + B)], [20, 19, 16.4, 19], bk); c.ball((2, 0, 48 + B), (18, 29, 15), bk); c.ball((8, 0, 34 + B), (12, 15, 16), lt, k=2)
    hz = 71 + B; c.ball((11, 0, hz), (13, 14, 16), bk, k=3); c.ball((16, 0, hz - 6), (9, 11, 10), lt, k=1.6) # 顔
    for y in (-1, 1): c.ball((23.6, y * 6.4, hz + 2), (4.4, 4.2, 3.2), '#1c1a20', cut=True, k=.8); c.rod((22.6, y * 1.6, hz + 5.4), (20, y * 12, hz + 10), 2.7, 1.8, dk, k=1); c.ball((20, y * 9.6, hz - 4.4), (4.4, 3.8, 4), bk, k=1.4)
    c.rod((23, 0, hz + 3), (27.4, 0, hz - 5.4), 2.3, 3.2, lt, k=1.4); c.box((25, 0, hz - 12 - p.hit * 2 - p.wind), (5, 7 - p.hit, 1.6 + p.hit * 3.4 + p.wind * 2), '#1c1a20', r=1.4, cut=True, k=.6)
    c.pop()
    # 足元に広がる根
    for i, (a, L, r) in enumerate(((-2.9, 40, 9), (-2.2, 38, 9), (-1.5, 36, 10), (-.8, 38, 10), (-.1, 38, 10), (.7, 36, 9), (1.5, 34, 9), (2.4, 34, 8))): b = a + .24 * math.sin(i * 2.1); c.limb([(X + math.cos(a) * 12, math.sin(a) * 12, 20), (X + math.cos(a) * 23, math.sin(a) * 23, 9), (X + math.cos(b) * L * .84, math.sin(b) * L * .84, 4), (X + math.cos(b) * L * 1.1, math.sin(b) * L * 1.1, 1.4)], [r, r * .74, r * .46, .9], [bk, dk], k=1.6)
    c.box((X, 0, -20), (60, 60, 20), dk, cut=True) # 地面より下を切り取る
    # 腕。手前の腕は、攻撃で前へ振り下ろす
    hands = []
    for y in (-1, 1):
        w = p.wave(.1 + (y > 0) * .35) * 1.4; q = (p.wind, p.hit) if y < 0 else (p.wind * .5, p.hit * .3); sh = M(2, y * 25, 52 + B); el = M(6 + q[1] * 16 - q[0] * 9, y * 42, 36 + w + q[0] * 24 + q[1] * 8); hn = M(26 + q[1] * 25 - q[0] * 22, y * (45 - q[1] * 12), 28 + w + q[0] * 62 - q[1] * 10 + (y > 0) * 12)
        c.limb([sh, sh * .5 + el * .5 + V3(-2, y * 2, 3), el, hn], [11.4, 9, 7.6, 7.6], [bk, bk], k=2); c.ball(hn, (8.4, 8, 8.4), bk, k=2); d = unit(hn - el); e = unit(np.cross(d, V3(0, y, 0) + .01)); hands.append((hn, d))
        for i, t in enumerate((-1.2, -.4, .4, 1.2)): b = unit(d + V3(0, t * .52, 0) + e * .1 * y); f0 = hn + b * 5; c.limb([f0, f0 + b * 7 + V3(0, 0, 1 - q[1] * 2), f0 + b * 13 + V3(1.5, 0, -3.4)], [3.4, 2.6, .7], [bk, lt], k=.8)
        c.limb([hn - d * 2, hn + unit(V3(.4, -y, .5)) * 9, hn + unit(V3(.8, -y * .7, .1)) * 14], [3.2, 2.6, .7], [bk, lt], k=.8)
        for (x, yy, h), (ex, ey, eh), r in (((-2, 26, 60), (-8, 34, 78), 4.6), ((3, 30, 58), (6, 42, 70), 3.6)): c.limb([M(x, y * yy, h + B), M((x + ex) / 2 - 1, y * (yy + ey) / 2, (h + eh) / 2 + 1 + B), M(ex, y * ey, eh + B)], [r, r * .7, .7], [bk, lt], k=1)
    def bark(v, n, q): a = np.arctan2(v[:, 1], v[:, 0] - X + 1e-6); g = np.sin(a * 13 + noise3(v * (.12, .12, .05), 3) * 9 + v[:, 2] * .03); r = shade(v, 0, 90, ('#54403c', '#6c5244', '#8a6a4c', '#a08058'), .08, .1); r = np.where((g < -.62)[:, None], r * .66, np.where((g > .86)[:, None], np.clip(r * 1.18, 0, 1), r)); return np.where(same(q, bk), r, np.where(same(q, lt) & (np.sin(v[:, 1] * 1.1 + noise3(v * .1, 5) * 6) < -.7)[:, None], q * .76, q))
    k = s.clay(c, tint=bark); H = lambda *q: M(q[0], q[1], hz + q[2])
    for y in (-1, 1): s.ball(H(21.6, y * 6.2, 1.8), 2.5 - p.hurt, '#8cffb0', 'eye', 12); s.ball(H(23.8, y * 6.2, 2), 1.15, '#ffffff', 'eye', 8)
    # 苔の外套と髭
    moss(s, k, 900, lambda v, n: (v[:, 2] > 50 + B) * (np.abs(v[:, 1]) > 12) * (n[:, 2] > -.1) * (v[:, 2] < 82) + .9 * (v[:, 0] < X - 6) * (v[:, 2] > 28) * (v[:, 2] < 80) + .35 * (v[:, 2] < 16) * (n[:, 2] > .4) * (fbm3(v * .08, 4) > .5), LEAF, 6, 2.6)
    R = np.random.RandomState(3); g = ('#2c5c34', '#4a8a3c', '#7cb848')
    for j, y in enumerate(np.linspace(-10, 10, 11)): L = 25 - abs(y) * 1.1 + (j % 2) * 5; f = p.wave(j * .17) * 1.6; o = H(20 - abs(y) * .45, y, -13 - abs(y) * -.3); Q = s.tube([o, o + V3(3.6, y * .06, -L * .4), o + V3(1.6 + f + p.hit * 4, y * .14, -L)], [2.2, 1.9, .5], g[j % 3], 'leaf', 7, 4); s.cards(Q[1::2], np.tile((1, -.3, .3), (len(Q[1::2]), 1)), np.stack([.2 + 0 * Q[1::2, 0], R.uniform(-1, 1, len(Q[1::2])), -.8 + 0 * Q[1::2, 0]], 1), 5.6, 2, g[(j + 1) % 3])
    for y in (-1, 1): Q = s.tube([H(24, y * 2, -7.6), H(24, y * 8, -8), H(21, y * 14, -12 + p.wave(.3) * .8), H(19, y * 18, -20 + p.wave(.4) * 1.4)], [2.6, 2.4, 1.8, .5], g[1], 'leaf', 8, 4); s.cards(Q[3::3], np.tile((.8, -.4, .5), (len(Q[3::3]), 1)), np.tile((.2, y, -.8), (len(Q[3::3]), 1)), 6.4, 2.3, g[2]) # 口髭
    # 冠の枝と樹冠
    A = np.linspace(0, 2 * math.pi, 11); s.tube([H(9 + math.cos(a) * 14.4, math.sin(a) * 15.4, 12 + math.sin(a * 3) * .8) for a in A], 2.8, gd, 'gold', 9, 3)
    for i, a in enumerate(np.linspace(-2.6, 2.6, 9)): b = H(9 + math.cos(a) * 14.6, math.sin(a) * 15.6, 13); d = V3(math.cos(a) * .28, math.sin(a) * .34, 1); L = 17 if i % 2 == 0 else 11; s.tube([b, b + d * L * .5, b + d * L], [2.6, 1.9, .2], [gd, '#ffe890'], 'gold', 7, 3); i % 2 == 0 and s.ball(b + V3(math.cos(a), math.sin(a), 0) * 2.6, 2.3, '#4cf0a8', 'gem', 10)
    sw = p.wave(.2) * 1.4 - p.hit * 4 + p.wind * 3; br = ['#5a4640', '#96744e']
    for q1, q2, r in (((-3, -9, 26), (-10, -25, 42), 13), ((-3, 9, 26), (-10, 25, 42), 13), ((2, -2, 28), (0, -4, 50), 15), ((-8, 0, 24), (-20, 0, 40), 13), ((4, -8, 24), (9, -18, 35), 9), ((4, 8, 24), (9, 19, 35), 9)): e = H(q2[0] + sw, q2[1], q2[2]); s.tube([H(4, q1[1] * .5, 10), H(*q1), e], [4.6, 3.4, 1.4], br, 'wood', 9, 4); s.clump(e, (r, r, r * .72), int(r * 7.4), 7.6, LEAF, shell=.62, droop=.25); [s.ball(e + V3(math.cos(t) * r * .7 + 2, math.sin(t) * r * .8 - 1, -r * .42 + (j % 2) * 3), 2.6, '#ffc83c', 'gem', 10) for j, t in enumerate((-2.2, -1.1, -.1, .9))]
    # 胸の樹心、肩の茸と花
    o = M(20, 0, 38 + B); pu = 1 + .06 * p.b + p.wind * .22; s.ball(o, 5.4 * pu, '#3ce898', 'glow', 16, (.8, 1, 1.15)); s.ball(o + V3(2.6, -1, 1.4), 2.9 * pu, '#d8ffe8', 'glow', 12)
    for y, dz in ((-1, 0), (1, 0)): s.tube([M(16, y * 11, 26 + B), M(21.4, y * 7.6, 31 + B), M(21.4, y * 8, 43 + B), M(15, y * 12, 50 + B)], [2.6, 2.2, 1.9, .8], br, 'wood', 8, 4)
    for x, y, h, q in ((8, -29, 63, '#ffd8e8'), (-2, -37, 57, '#fff4d8'), (12, 27, 60, '#ffd8e8'), (14, -20, 57, '#fff4d8')): blossom(s, M(x, y, h + B), 5, (.4, -.6, .8), q, n=6)
    for a, h, r in ((-1.1, 14, 6.4), (-.75, 20, 5), (-1.9, 17, 5.4)): b = V3(X + math.cos(a) * 19.4, math.sin(a) * 19.4, h); s.lathe([(0, r * .3, '#f0903c'), (r * .6, r * .24, '#f0903c'), (r, 0, '#c4602c'), (r * .8, -.8, '#ffe8c0'), (0, -.9, '#ffe8c0')], '#f0903c', 'leaf', b, (math.cos(a) * .3, math.sin(a) * .3, 1), 16)
    s.mark('head', H(16, 0, 0)); s.mark('mouth', hands[0][0] + hands[0][1] * 8); s.mark('heart', o)
