# 地下11〜15階　朽葉の根窟の敵
import math
import numpy as np
from kit3 import *
from clay import Clay, curve
from foe import foe
from parts import *
FALL = ('#8a3418', '#d0581c', '#f08c2c', '#ffc850')

@foe(60, foot=7, turn=-40, tilt=12)
def pitcher(s, p):
    """蜜壺草。甘い蜜で獲物を誘う、大口の壺の植物"""
    B = p.b * .8; X = -p.wind * 3 + p.hit * 4 - p.hurt * 3; tl = -p.wind * 10 + p.hit * 16; c = Clay(.36, .8); rd, dk, gn = '#c8483a', '#7a2434', '#5a8a3a'; M = lambda *q: V3(X + q[0] + (q[2]) * math.tan(math.radians(tl)), q[1], q[2])
    prof = [(3, 1.6), (8.6, 4), (11.6 + B * .3, 9.6), (11.4 + B * .3, 15), (8.6, 21), (7.8, 25), (9.8, 28 + B)]; Q, _ = curve(prof, 1., 5); cols = ['#e8b04a' if h < 5 else '#e0743c' if h < 11 else rd if h < 20 else dk if h < 25.4 else '#f0c060' for r, h in Q]
    V = [(r, h, q) for (r, h), q in zip(Q, cols)] + [(8.4, 29 + B, '#fff0a0'), (7.2, 27.4 + B, '#5a1830'), (6, 23, '#3a1024'), (0, 22.6, '#3a1024')]; sh = math.tan(math.radians(tl)); s.lathe(V, rd, 'slime', (X, 0, 0), (sh, 0, 1), 28)
    R = np.random.RandomState(8) # 斑点と蜜
    for _ in range(26): a = R.uniform(-2.7, .4); h = R.uniform(6, 21); r = np.interp(h, Q[:, 1], Q[:, 0]) - .1; s.ball(M(math.cos(a) * r, math.sin(a) * r, h), R.uniform(.6, 1.25), '#7a2434' if h > 10 else '#c04a2c', 'soft' if 0 else 'slime', 8, (.8, .8, 1.2))
    lid = [(0, -5), (4, -9), (12, -8.4), (17, 0), (12, 8.4), (4, 9), (0, 5)]; L = math.radians(52 - p.hit * 34 + p.wind * 10 + p.b * 3); o = M(-8.6, 0, 29 + B); panel(s, lid, plane(o, (math.cos(L), 0, math.sin(L)), (0, 1, 0), lambda u, v: -.018 * (u - 6) ** 2 - .02 * v * v), paintby(rd, (lambda u, v: u > 14.4, '#f0a040'), (lambda u, v: np.abs(np.sin(np.arctan2(v, u + 3) * 9)) < .16, dk), (lambda u, v: np.hypot((u - 8) % 5 - 2.5, (v + 2) % 5 - 2.5) < .8, '#f0c060')), 'slime', res=.45)
    for y in (-1, 1): eye(s, M(9 - (y < 0) * 1.4, y * 4.4 - (y < 0) * 3.2, 17), 1.8, '#ffe46a', '#3a1024', side=-1 if y < 0 else -.2, size=.45, flat=(.9, .9, 1.2))
    spikes(s, [M(math.cos(a) * 8.8, math.sin(a) * 8.8, 28.4 + B) for a in np.linspace(-2.2, 1.6, 9)], [(math.cos(a) * -.4, math.sin(a) * -.4, -1) for a in np.linspace(-2.2, 1.6, 9)], 3, .8, '#fff4d0')
    for i, (a, h) in enumerate(((-1.8, 3), (-.9, 2.2), (-.2, 3.4))): b = M(math.cos(a) * 9.4, math.sin(a) * 9.4, 27.6 + B); s.tube([b, b + V3(.2, -.3, -h - p.wave(i * .3) * .7)], [.95, .7], '#ffd04a', 'gem', 8, 3); s.ball(b + V3(.2, -.3, -h - p.wave(i * .3) * .7), 1.15, '#ffe48a', 'gem', 8)
    for y in (-1, 1): # 腕の蔓
        w = p.wave(.2 + (y > 0) * .4) * 1.6; e = p.hit * 5; Q2 = s.tube([M(-6, y * 7, 6), M(-8, y * 14, 10), M(-2 + e * .4, y * 18, 19 + w), M(6 + e, y * 17, 25 + w - p.hit * 3), M(9 + e, y * 14, 21 + w)], [2, 1.8, 1.5, 1.2, .5], ['#3f6a34', gn, '#8cbc4c'], 'leaf', 9, 5); spikes(s, Q2[4::4], (-.2, y * .3, 1), 2.2, .7, '#e8dca0', 'horn'); s.cards(Q2[7:9], np.array([(-.3, -.8, .6)] * 2), np.array([(-.4, y, .8), (-.8, y * .2, .9)]), 5.4, 2, '#8cbc4c')
    A = np.linspace(0, 2 * math.pi, 9, endpoint=False) + .2; s.cards(np.stack([X + np.cos(A) * 5, np.sin(A) * 5, 0 * A + 1.6], 1), np.tile((0, 0, 1.), (9, 1)), np.stack([np.cos(A), np.sin(A), 0 * A + .46], 1), 13, 3.6, gn, droop=.42)
    s.mark('head', M(8, 0, 17)); s.mark('mouth', M(4, 0, 29))

@foe(64, foot=12, turn=-36, tilt=18)
def spider(s, p):
    """琥珀蜘蛛。腹に琥珀を抱く、毛深い大蜘蛛"""
    B = p.b * .7; X = 1 - p.wind * 4 + p.hit * 4 - p.hurt * 3; z = 13 + B + p.wind * 1 + p.hit * 2; dk, md, lt = '#3a2430', '#6e4434', '#c08450'; c = Clay(.36, 1.2)
    c.ball((X + 4, 0, z), (6.6, 6, 4.8), md); c.ball((X + 10, 0, z + .8), (4.6, 5, 4.2), md); k0 = V3(X - 12, 0, z + 5 + B * .4)
    c.ball(k0 + (6.6, 0, -2.6), (4, 3.4, 3.2), dk); c.ball(k0 + (0, 0, -2), (10.6, 9.8, 7.4), dk, k=.6); k = s.clay(c)
    s.ball(k0 + (-1, 0, .6), 10.2, '#f09a28', 'gem', 22, (1.08, 1, .94)); s.ball(k0 + (1.6, -7, 4.4), 3.4, '#ffd468', 'gem', 10, (1.2, .8, .9)); s.ball(k0 + (3.4, -7.8, 6.2), 1.1, '#fff8d8', 'eye', 8)
    for a in np.linspace(-.2, math.pi + .2, 9): # 琥珀を抱える爪
        s.tube([k0 + V3(math.cos(a) * 9.6 - 1, -6.4, math.sin(a) * 7.8 - 2.4), k0 + V3(math.cos(a) * 8.8 - 1, -8.2, math.sin(a) * 7 - 1), k0 + V3(math.cos(a) * 6.2 - 1, -9.4, math.sin(a) * 4.8 + .4)] if a > 9 else [k0 + (0, 0, -6), k0 + (0, 0, -6.4)], [1.1, .8, .2], dk, 'shell', 6, 3)
    for i in range(4): x = -7.4 + i * 4.4; r = math.sqrt(max(.1, 1 - (x / 11.4) ** 2)); s.tube([k0 + V3(x - 1, -10.4 * r * math.cos(a), 9.8 * r * math.sin(a) + .4) for a in np.linspace(-.5, 2.2, 7)], [1, .95, .9, .85, .8, .7, .5], dk, 'shell', 6, 3)
    fur(s, k, 60, lambda v, n: (v[:, 0] > X - 1) * (n[:, 2] > -.1), (-1, 0, .1), 2.8, 1, lt, lift=.6); fur(s, k, 40, lambda v, n: (v[:, 0] < X - 6) * (v[:, 2] < z + 3), (-.6, 0, -.8), 3, 1.1, md, lift=.6)
    for y in (-1, 1):
        for x, h, r in ((13.6, 2.6, 1.35), (12.4, 4.4, .95), (13.4, .2, .8)): s.ball((X + x, y * (1.9 if r > 1 else 3.6), z + h), r, '#ff3c50', 'eye', 10); s.ball((X + x + .7, y * (1.9 if r > 1 else 3.6) - .5, z + h + .5), .35, '#ffe0e0', 'eye', 6)
        s.tube([(X + 12.6, y * 2.4, z - 1.6), (X + 15.6, y * 2.8, z - 3.4), (X + 15.4 + p.hit * 2, y * 1.6, z - 7.4 - p.hit)], [2, 1.5, .25], [md, '#f4e0b8', '#f4e0b8'], 'bone', 8, 4)
        for i, (a, L) in enumerate(((.98, 1.02), (.34, .94), (-.36, .94), (-1.0, 1.06))): # 脚
            w = p.wave(i * .27 + (y > 0) * .5) * .5; lf = (p.wind * 9 + p.hit * 5) * (i == 0); f = V3(X + 3 + math.sin(a) * 21 * L + p.hit * 3 * (i == 0), y * math.cos(a) * 18 * L, .6 + lf); h = V3(X + 4 + math.sin(a) * 5, y * 4.6, z); m = h * .5 + f * .5 + V3(0, 0, 14 - z * .5 + w + 8 + lf * .4); m2 = f * .8 + h * .2 + V3(0, 0, 7.6); s.tube([h, h * .5 + m * .5 + (0, 0, 1.4), m], [1.8, 2, 1.5], [md, md], 'fur', 8, 4); s.ball(m, 1.6, lt, 'fur', 8); s.tube([m, m2], [1.4, 1.1], dk, 'fur', 8, 3); s.tube([m2, f], [1.15, .25], [lt, dk], 'fur', 7, 3)
    s.mark('head', (X + 12, 0, z + 1)); s.mark('mouth', (X + 15, 0, z - 3))

@foe(64, foot=6, turn=-54, tilt=9, cx=3)
def treant(s, p):
    """朽木の古株。洞の顔を持ち、紅葉の枝を振るう切り株"""
    B = p.b * .6; X = -p.wind * 3 + p.hit * 4 - p.hurt * 3; tl = -p.wind * 8 + p.hit * 10; c = Clay(.38, 1.6); bk, dk, lt = '#8a5a3c', '#4e3030', '#c08a58'; M = lambda *q: c_at(X, 4, tl, q)
    c.push((X, 0, 4), ry=tl); c.limb([(0, 0, 3), (-.6, 0, 10), (-.4, 0, 19 + B), (-1, 0, 28 + B)], [10.4, 8.4, 8.2, 8.6], bk)
    for a, L in ((-2.7, 12), (-1.7, 13), (-.8, 14), (.2, 13), (1.2, 13), (2.4, 12)): c.limb([(math.cos(a) * 5, math.sin(a) * 5, 5), (math.cos(a) * 9.4, math.sin(a) * 9.4, 1.6), (math.cos(a) * L, math.sin(a) * L, -2.4)], [4.2, 3, 1], bk)
    c.ball((-1, 0, 38 + B), (9.4, 9.4, 8), dk, cut=True, k=.6)
    for y in (-1, 1): c.ball((8.6, y * 4.2, 21 + B), (3.6, 2.7, 2.6), '#1e1420', cut=True, k=.8); c.rod((8, y * 1.4, 23.4 + B), (6.4, y * 7.4, 26 + B), 1.7, 1.2, lt, k=.8)
    c.rod((8, 0, 20 + B), (10.6, 0, 16.6 + B), 1.5, 2, lt, k=1); c.box((9, 0, 11.4 + B - p.hit), (4, 5, 1.7 + p.hit * 1.8), '#1e1420', r=1.3, cut=True, k=.6); c.pop()
    for y in (-1, 1): # 枝の腕
        up = p.wind * 12 - p.hit * 7 if y < 0 else p.wind * 3; e = p.hit * 9 if y < 0 else 0; w = p.wave(.1 + (y > 0) * .4) * .8; lo = 9 * (y < 0) * (1 - p.wind); el = M(2 + e * .4, y * 15.6, 19 + w + up * .5 - lo * .5); hd = M(7 + e, y * 19, 28 + w + up - lo); c.limb([M(0, y * 6, 20), M(-1, y * 11, 17), el, hd], [3.4, 2.8, 2.6, 3.4], [bk, bk]); c.ball(hd, (3.6, 3.4, 3.8), bk)
        for a in (-.7, 0, .7): c.rod(hd, hd + V3(2.6, y * 1 + a * 4, 5.4 - abs(a) * 2), 1.4, .4, lt, k=.5)
    def bark(v, n, q): e = (np.abs(q - np.array(rgb(bk))).sum(1) < .05); a = np.arctan2(v[:, 1], v[:, 0] - X); g = np.sin(a * 11 + noise3(v * (.3, .3, .12), 3) * 5); r = np.where((g < -.55)[:, None], np.array(rgb('#5e3a30')), np.where((g > .8)[:, None], np.array(rgb('#a87048')), q)); return np.where(e[:, None], r, q)
    k = s.clay(c, tint=bark)
    s.lathe([(0, 0, '#e8b878'), (2, 0, '#c08a50'), (2.6, 0, '#e8b878'), (4.4, 0, '#c08a50'), (5, 0, '#e8b878'), (7, 0, '#e8b878')], '#e8b878', 'wood', M(-1, 0, 30.4 + B), (math.sin(math.radians(tl)) + .1, 0, 1), 20)
    for y in (-1, 1): s.ball(M(6.7, y * 4.1, 20.8 + B), 1.5 - p.hurt * .6, '#ffb43a', 'eye', 10); s.ball(M(7.8, y * 4.1, 20.8 + B), .6, '#fff4c0', 'eye', 8)
    br = ['#6a4432', '#a87048']
    for q0, q1, q2, r in ((( -4, -3, 29), (-9, -6, 36), (-13, -5, 41), 5), ((-3, 4, 29), (-5, 9, 36), (-3, 12, 42), 5), ((1, -5, 29), (3, -7, 34), (7, -7, 38), 3.4)): s.tube([M(*q0), M(*q1), M(*q2)], [1.8, 1.4, .6], br, 'wood', 8, 4); s.clump(M(*q2) + V3(p.wave(.3) * .5, 0, 0), (r, r * .8, r * .7), int(r * 5), 4, FALL, droop=.2)
    moss(s, k, 60, lambda v, n: (n[:, 2] > .3) * (v[:, 2] < 14) * (v[:, 2] > 3), ('#5a5a28', '#8a8a34', '#c0b04a'), 2.6, 1.2)
    for y, x, h, r in ((-8, 5, 9, 3.2), (-9, 2, 13, 2.4), (9, 4, 15, 2.6)): s.lathe([(0, 1.2, '#e86a3c'), (r * .6, 1, '#e86a3c'), (r, 0, '#c84a30'), (r * .8, -.5, '#fff0d0'), (0, -.6, '#fff0d0')], '#e86a3c', 'leaf', M(x, y, h), (.3, .5 * (1 if y > 0 else -1), 1), 14) # 棚状の茸
    s.mark('head', M(6, 0, 19)); s.mark('mouth', M(8, 0, 11))

def c_at(X, z, ry, q): a = math.radians(ry); return V3(X + q[0] * math.cos(a) + q[2] * math.sin(a), q[1], z - q[0] * math.sin(a) + q[2] * math.cos(a))

@foe(104, foot=6, turn=-38)
def bear(s, p):
    """紅葉熊。背に紅葉の茂みと枝を生やした、立ち上がる大熊"""
    B = p.b * .8; X = -6 - p.wind * 4 + p.hit * 8 - p.hurt * 5; ln = -p.wind * 5 + p.hit * 14; md, dk, lt = '#8a5236', '#54303a', '#d8a468'; c = Clay(.5, 2.6); M = lambda *q: c_at(X, 16, ln, (q[0], q[1], q[2] - 16))
    c.push((X, 0, 16), ry=ln); c.ball((-3, 0, 6), (17, 15.4, 17), md); c.ball((0, 0, 26 + B), (15, 14.6, 15), md); c.ball((4.6, 0, 40 + B), (11.4, 12.4, 10), md); c.ball((9, 0, 12 + B * .5), (9.4, 10.6, 13.4), lt, k=1.2); c.pop()
    hd = M(14 + p.hit * 2, 0, 65 + B - p.wind * 1); u = -4 + p.wind * 16 - p.hit * 4; H_ = lambda x, y, h: hd + V3(x * math.cos(math.radians(u)) - h * math.sin(math.radians(u)), y, x * math.sin(math.radians(u)) + h * math.cos(math.radians(u)))
    c.ball(hd, (8.8, 8.6, 8.2), md); c.rod(H_(5, 0, -1), H_(12.6, 0, -1.6), 4.8, 3.3, lt, k=1.4); c.ball(H_(15.4, 0, .4), (1.7, 2.1, 1.5), '#241a24', k=.4)
    j = math.radians(16 + p.hit * 22 + p.wind * 14); J = lambda x, y, h: H_(4 + x * math.cos(j) + h * math.sin(j), y, -4.4 - x * math.sin(j) + h * math.cos(j)); c.rod(J(0, 0, 0), J(8.4, 0, 0), 3, 2.2, lt, k=.6); c.rod(J(1, 0, 1.4), J(7.6, 0, 1.2), 1.9, 1.4, '#a8344a', k=.2)
    for y in (-1, 1):
        c.ball(H_(-3.4, y * 7, 7), (2.8, 3, 3.2), md, k=1); c.ball(H_(-2, y * 7.2, 7), (1.6, 1.8, 2), lt, k=.3)
        f = X + 5 - y * 1; c.limb([(f - 5, y * 10, 17), (f + 2, y * 13, 12), (f, y * 13, 4)], [9.6, 7.6, 5.4], [md, md, dk]); c.ball((f + 4, y * 13, 3), (7.4, 5.4, 3.2), dk)
        if y < 0: a = 10 + p.wind * 22 - p.hit * 16; el, pw = M(11 + p.hit * 6, -21, 44 + a * .5), M(22 + p.hit * 9 - p.wind * 8, -20, 53 + a)
        else: a = p.wind * 14 - p.hit * 12; el, pw = M(13, 20, 36 + a * .4), M(27 + p.hit * 4 - p.wind * 6, 17, 42 + a)
        c.limb([M(3, y * 11, 46 + B), M(6, y * 17, 41 + B + (y < 0) * 2), el, pw], [8, 6.8, 5.6, 5.4], [md, md, dk]); c.ball(pw, (5.4, 5.2, 5.4), dk); d = unit(pw - el); q = unit(np.cross(d, (1, 0, .2))); g = unit(np.cross(q, d)); g = g if g[0] > 0 else -g; s.ball(pw + g * 4.6 + d * .4, 2.3, '#c07860', 'soft' if 0 else 'skin', 8)
        spikes(s, [pw + d * 4 + q * t * 2.3 + g * 1.6 for t in (-1.5, -.5, .5, 1.5)], d * .9 + g * .7, 5.4, 1.15, '#fff4dc')
        spikes(s, [(f + 10, y * 13 + t * 2.4, 2) for t in (-1.2, 0, 1.2)], (1, 0, -.25), 3, 1, '#fff4dc')
    e_ = lambda q, h: np.abs(q - np.array(rgb(h))).sum(1) < .05
    k = s.clay(c, tint=lambda v, n, q: np.where(e_(q, md)[:, None], shade(v, 4, 74, ('#5a3036', '#7a4434', '#96603c', '#b07a48'), .10, .16), q))
    fur(s, k, 260, lambda v, n: (v[:, 2] > 8) * (v[:, 2] < 66) * (n[:, 0] < .75) * (np.abs(n[:, 1]) + np.abs(n[:, 0]) > .4), (-.3, 0, -1), 6.4, 1.9, lift=.22); fur(s, k, 60, lambda v, n: (v[:, 2] > 50) * (v[:, 2] < hd[2] + 3) * (v[:, 0] < hd[0] + 4) * (v[:, 0] > hd[0] - 9), (-.5, 0, -1), 6, 1.9, lift=.35); fur(s, k, 36, lambda v, n: (n[:, 0] > .5) * (v[:, 2] > 40) * (v[:, 2] < 54), (.1, 0, -1), 6, 2, '#ecc890', lift=.25)
    moss(s, k, 430, lambda v, n: (n[:, 0] < -.05) * (v[:, 2] > 18) * (v[:, 0] < X + 12) * (fbm3(v * .12, 3) > .36), FALL, 4.4, 1.9)
    br = ['#5a3a30', '#a87048']
    for q0, q1, q2, r in (((-9, -7, 44), (-16, -10, 56), (-19, -11, 66), 6.4), ((-9, 5, 46), (-12, 9, 60), (-9, 12, 72), 6.4), ((-13, -4, 34), (-22, -7, 42), (-27, -8, 48), 5)): s.tube([M(*q0), M(*q1), M(*q2)], [2.6, 2, .8], br, 'wood', 8, 4); s.clump(M(*q2) + V3(p.wave(.3) * .7, 0, 0), (r, r * .8, r * .7), 26, 5, FALL, droop=.2)
    for y in (-1, 1): eye(s, H_(5.6, y * 5, 2.4), 1.45, '#ffd040', side=y); spikes(s, [H_(x, y * 2.4, -4) for x in (12, 8.6)], (.1, 0, -1), 3.6, .95, '#fff8e8'); spikes(s, [J(x, y * 1.8, 1.2) for x in (7.8, 5)], (.1, 0, 1), 2.8, .8, '#fff8e8'); s.tube([H_(3.4, y * 5.4, 4.6), H_(7.6, y * 3.8, 3.8)], [1.2, .8], dk, 'fur', 6, 2)
    s.mark('head', hd); s.mark('mouth', H_(12, 0, -4))
