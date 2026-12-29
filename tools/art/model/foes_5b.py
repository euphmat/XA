# 地下21〜25階　樹心の聖域の敵（続き）
import math
import numpy as np
from kit3 import *
from clay import Clay, curve
from foe import foe
from parts import *
from parts_b import *
GOLD, LEAF, WHITE = '#e8b440', ('#2c7048', '#4ca858', '#a0dc6c'), '#f4f0e0'

def figure(s, M, h, dress, sk, hands, k=1., arm=None, bust=True, res=.4):
    """人の上半身。h は (腰, 肩) の高さ、hands は手の位置（手前、奥）、arm は袖の色"""
    w, t = h; c = Clay(res, 1.4); L = lambda x, y, u: M(x * k, y * k, w + (t - w) * u); c.limb([L(0, 0, 0), L(0, 0, .5), L(.8, 0, 1)], np.array([4.4, 4, 4.6]) * k, dress, mat='cloth'); c.ball(L(.8, 0, .9), np.array((4.4, 6.6, 4)) * k, dress, mat='cloth', k=1)
    if bust: [c.ball(L(3.6, y * 2.5, .76), np.array((2.8, 2.8, 2.8)) * k, dress, mat='cloth', k=1) for y in (-1, 1)]
    c.rod(L(.8, 0, 1.06), M(1.4 * k, 0, t + 5 * k), 2 * k, 1.9 * k, sk, mat='face', group=1); c.ball(L(2.2, 0, 1.08), np.array((2.4, 4.4, 1.9)) * k, sk, mat='face', group=1)
    for y, q in zip((-1, 1), hands):
        a = L(.8, y * 6.6, .98); q = np.asarray(q, float); e = a * .5 + q * .5 + V3(-1.2, y * 1.8, -2.6) * k; c.limb([a, e, q], np.array([2.3, 1.9, 1.5]) * k, arm or sk, mat='cloth' if arm else 'face', group=2); c.ball(q, 1.9 * k, sk, mat='face', group=3, k=.5); d = unit(q - e); [c.rod(q, q + (d * 3.2 + V3(0, j * 1., .5)) * k, .8 * k, .45 * k, sk, mat='face', group=3, k=.3) for j in (-1, 0, 1)]
    s.clay(c)
def ringo(s, o, U, V, R, r, col, mat='gold', n=33): s.tube([np.asarray(o, float) + (U * math.cos(a) + V * math.sin(a)) * R for a in np.linspace(0, 2 * math.pi, n)], [r] * n, col, mat, 7, 1)
def note(s, o, k, col): # 光の音符
    o = np.asarray(o, float); s.ball(o, 1.4 * k, col, 'glow', 8, (1.2, 1, .9)); s.tube([o + V3(1.2 * k, 0, 0), o + V3(1.2 * k, 0, 5 * k), o + V3(3 * k, 0, 4 * k)], [.5 * k, .5 * k, .4 * k], col, 'glow', 5, 1)

@foe(74, foot=5, turn=-36, tilt=10)
def crystal(s, p):
    """琥珀の結晶体。中に光る種を宿し、白い根と若葉が絡む琥珀の結晶"""
    X = -p.wind * 2 + p.hit * 4 - p.hurt * 3; z = 30 + p.b * 1.8; am, dk, lt = '#ffb43c', '#e07c24', '#ffe07c'; g = p.wind * .8 + p.hit; T = 2 * math.pi * p.t
    s.gem((X, 0, z - 20), 9.6, 50, am, (.05, 0, 1), 6)
    for a, r, h, t, o, q in ((-2.5, 4.4, 24, .55, -12, dk), (-.7, 4, 19, .62, -13, lt), (.8, 4.4, 26, .5, -12, dk), (2.2, 4.4, 24, .5, -12, lt), (-1.6, 3, 13, .8, -13, lt)): d = V3(math.cos(a), math.sin(a), 0); s.gem(V3(X, 0, z + o) + d * 7, r, h, q, d * t + V3(0, 0, 1), 6)
    q = V3(X + 7.6, -5.2, z + 8); s.ball(q, 4.8 + g * 1.2, '#ffe898', 'glow', 16, (.6, .9, 1.1)); s.ball(q + (1.6, -1, 0), 3 + g * .8, '#ffffff', 'glow', 12, (.6, .9, 1.1)); s.cards(np.array([q + (1.4, -1.4, 3)] * 2), np.array([(.8, -.6, .1)] * 2), np.array([(-.5, -.5, 1), (.5, .6, 1)]), 5, 1.9, '#58b05c')
    br = ['#8a6a4a', '#d8c49c', '#f4ecd0']
    for a0, dz, r in ((0, -14, 10.6), (2.4, -10, 11.4)): V = [(X + r * math.cos(a0 + t * 3.6), r * math.sin(a0 + t * 3.6), z + dz + t * 12 - 3) for t in np.linspace(0, 1, 9)]; s.tube(V, [.3, 1.5, 2, 1.9, 1.7, 1.5, 1.2, .8, .2], br[2], 'wood', 8, 3); s.cards(np.array(V)[[1, 3, 4, 6, 7]], unit(np.array(V)[[1, 3, 4, 6, 7]] - (X, 0, z)), np.array([(.3, -.3, 1), (-.4, .2, -1), (.5, 0, 1), (.2, .3, 1), (-.5, 0, .8)]), 5, 1.9, np.array([rgb(LEAF[i]) for i in (1, 2, 0, 2, 1)]))
    for j in range(5): a = j * 1.26; s.tube([(X + 5 * math.cos(a), 5 * math.sin(a), z - 15), (X + 7 * math.cos(a) + p.wave(j * .2), 7 * math.sin(a), z - 21), (X + 4 * math.cos(a + .6) + p.wave(j * .2) * 1.6, 5 * math.sin(a + .6), z - 26 - (j % 2) * 2)], [2, 1.3, .2], br[1 + j % 2], 'wood', 7, 4)
    for i in range(6): a = T / 1 * 1 + i * math.pi / 3; r = 22 + g * 2; s.gem((X + r * math.cos(a), r * math.sin(a), z + 4 + 9 * math.sin(a * 2 + 1)), 1.9 - (i % 2) * .5, 7 - (i % 2) * 2, (lt, am)[i % 2], (.2 * math.cos(a), .2 * math.sin(a), 1))
    ringo(s, (X, 0, z - 6), V3(1, 0, .22), V3(0, 1, 0), 21, .9, GOLD)
    if p.hit: s.tube([q, q + (16, 0, 0)], [3, 1.2], '#fff2b8', 'glow', 10, 2); s.ball(q + (2, 0, 0), 5, '#ffffff', 'glow', 12)
    s.mark('head', q)

@foe(82, foot=8, turn=-34, tilt=10, cx=1)
def griffin(s, p):
    """陽光の鷲獅子。白い鷲の頭と、金色の翼と、獅子の体を持つ"""
    B = p.b * .5; X = -5 - p.wind * 4 + p.hit * 6 - p.hurt * 4; hz = 24 + B - p.wind * 3 + p.hit * 4; pz = 22 + B * .7; gd, dk, lt, wh, yl = '#dca048', '#a86a34', '#f4cc78', '#f8f4e8', '#f8c03c'; c = Clay(.42, 2)
    c.ball((X + 7, 0, hz + 1), (8, 7, 8.4), gd); c.ball((X - 3, 0, (hz + pz) / 2), (9, 5.6, 6), gd); c.ball((X - 12, 0, pz), (7, 6.2, 7), gd); hd = V3(X + 16 + p.hit * 4, 0, hz + 16 + B * .6 - p.wind * 4 - p.hit * 5); c.limb([(X + 8, 0, hz + 3), (X + 12, 0, hz + 9), hd - (1, 0, 2)], [8, 6.4, 5], wh); c.ball(hd, (5.6, 5.2, 5), wh)
    for y in (-1, 1):
        r = X - 13 - y * 2; c.limb([(r, y * 4.8, pz - 1), (r + 4.4, y * 5.8, pz - 9), (r - 3, y * 5.8, 7.6), (r - .6, y * 5.8, 2.6)], [6.4, 3.8, 2.1, 2.1], [gd, gd, dk]); c.ball((r + 1.4, y * 5.8, 1.9), (3.8, 2.9, 1.9), dk)
        st = p.hit * 11 * (1 if y < 0 else .5); up = (p.hit * 11 + p.wind * 9) * (1 if y < 0 else .3); f = X + 9 + y * 2.4; ft = V3(f + 2 + st, y * 5.8, 3 + up); c.limb([(f, y * 5, hz - 3), (f + 1 + st * .5, y * 5.8, 11 + up * .7)], [5.2, 3], gd); c.limb([(f + 1 + st * .5, y * 5.8, 11 + up * .7), ft], [2.2, 1.8], yl, mat='horn', group=1); [c.rod(ft, ft + (4.2, t * 2.6, -1.4 + up * .05), 1.4, .7, yl, mat='horn', group=1, k=.4) for t in (-1, 0, 1)]; c.rod(ft, ft + (-3, 0, -1.2), 1.2, .6, yl, mat='horn', group=1, k=.4)
        spikes(s, [ft + (4.2, t * 2.6, -1.4 + up * .05) for t in (-1, 0, 1)], (1, 0, -.6), 2.6, .8, '#4c3428', 'horn', .4)
    w = p.wave(.1) * 2.4; c.limb([(X - 18, 0, pz + 1), (X - 25, w * .4, pz - 2), (X - 31, w, pz + 3), (X - 32, w * 1.4, pz + 10)], [2.4, 1.8, 1.7, 1.6], gd); k = s.clay(c, tint=lambda v, n, q: np.where(same(q, gd), shade(v, 8, 32, (dk, gd, gd, lt), .1), q))
    fur(s, k, 60, lambda v, n: (v[:, 0] > X + 2) * (v[:, 2] > hz + 1) * (v[:, 2] < hd[2] - 1), (-.5, 0, -1), 6, 2.1, wh, lift=.3, bend=1); fur(s, k, 26, lambda v, n: (v[:, 0] > X + 9) * (v[:, 2] < hz + 5) * (v[:, 2] > hz - 6) * (n[:, 0] > .1), (-.2, 0, -1), 5.4, 2, '#fffaf0', lift=.25); fur(s, k, 16, lambda v, n: (v[:, 0] < hd[0] - 1) * (v[:, 2] > hd[2] + 1), (-1, 0, .3), 5.4, 1.7, wh, lift=.45); fur(s, k, 26, lambda v, n: (v[:, 0] < X - 29) * (v[:, 2] > pz + 5), (-.3, 0, 1), 5.6, 1.9, dk, lift=.4)
    j = p.hit * 24 + p.hurt * 10; s.tube([hd + (4, 0, .6), hd + (8.4, 0, .4), hd + (10.8, 0, -1.6), hd + (10.2, 0, -5)], [3.2, 2.6, 1.7, .3], yl, 'horn', 10, 4); s.tube([hd + (4, 0, -2), hd + (7.6 - j * .04, 0, -3 - j * .1)], [2, .7], '#d88c28', 'horn', 8, 2)
    for y in (-1, 1): eye(s, hd + (3.4, y * 3.7, 1.2), 1.5, '#ffb42c', '#2a1420', side=y * .8, size=.45); s.tube([hd + (1, y * 3.4, 3.6), hd + (6.6, y * 2.6, 2)], [1, .5], '#d8c8a8', 'fur', 6, 2); s.tube([hd + (-1.4, y * 3, 3.4), hd + (-4.4, y * 4.6, 9)], [1.7, .2], wh, 'fur', 7, 2)
    f = p.wave(.1) * 5 + p.wind * 24 - p.hit * 16
    for y in (-1, 1): featherwing(s, (X + 3, y * 5.6, hz + 5), y, 46 + f, (34 if y < 0 else 4) - p.hit * 10, 1.16, ('#e89a34', '#a85c24', '#f8c04c', '#ffe48a', '#fff8e0'), rim='#b45c2c', res=.42)
    s.mark('head', hd); s.mark('mouth', hd + (8, 0, -2))

@foe(88, foot=8, turn=-32, tilt=9, cx=1)
def unicorn(s, p):
    """白枝の一角獣。白い枝の角と、若葉のたてがみを持つ、白い一角獣"""
    X = -4 - p.wind * 4 + p.hit * 5 - p.hurt * 3; z = 29 - p.wind * 1.6 + p.hit * 2; wh, md, dk = '#f8f4ec', '#dcd4d8', '#b4a8bc'; c = Clay(.4, 1.8); hd, nose, H, N = horse(c, p, X, z, wh, md, dk, GOLD, .8); k = s.clay(c, tint=lambda v, n, q: np.where(same(q, wh), shade(v, 12, 34, (md, wh, wh, '#ffffff'), .1), q))
    N = curve(np.array(N, float), 1., 5)[0]; G = [LEAF[1], '#78c860', LEAF[2], '#d8f090', LEAF[0]]
    for i, q in enumerate(N): # 若葉のたてがみ
        r = 6.4 - 2.6 * i / len(N); w = p.wave(i * .12) * .12
        for y in (-1, 0, 1): b = q + V3(-.70, y * .4, .7) * r; s.tube([b, b + V3(-3 - w * 4, y * 1.6, 1.4), b + V3(-7 - w * 14 - p.hit * 2, y * 2.4, -2.4), b + V3(-8.4 - w * 20 - p.hit * 4, y * 2.6, -7)], [1.6, 1.9, 1.4, .2], G[(i + y) % 5], 'hair', 7, 4)
    for y in (-1, 0, 1): b = H(-1, y * 1.4, 4); s.tube([b, H(2.4, y * 2, 5.2), H(5.4, y * 2.6, 2.4 - abs(y))], [1.6, 1.6, .2], G[y + 2], 'hair', 7, 4)
    for i in range(6): y = (i % 3 - 1) * 1.; w = p.wave(i * .1) * 1.6; b = V3(X - 17, y, z + 5); s.tube([b, b + V3(-6, y * 1.6, 3 - i * .5), b + V3(-11 - w * .4, y * 2.6, -6 - i), b + V3(-12 - w, y * 3, -17 + i)], [2, 2.6, 2.2, .3], G[i % 5], 'hair', 8, 5)
    br = ['#d8c49c', '#f4ecd0', '#fffaf0']; d = unit(H(.12, 0, 1) - hd); b = H(2, 0, 4); s.tube([b, b + d * 8, b + d * 19], [1.9, 1.4, .2], br[1], 'horn', 8, 4); s.tube([b + d * (1 + t * 15) + 1.6 * (1 - t * .85) * (V3(0, 1, 0) * math.cos(t * 20) + unit(np.cross(d, (0, 1, 0))) * math.sin(t * 20)) for t in np.linspace(0, 1, 26)], [.55] * 26, GOLD, 'gold', 5, 1) # 角
    for t, y, L in ((6, -1, 6), (9, 1, 5.4)): q = b + d * t; e = q + d * L * .7 + V3(-1, y * L * .8, 0); s.tube([q, (q + e) / 2 + V3(0, y * 1, 0), e], [1, .8, .2], br[1], 'horn', 6, 3); s.cards(np.array([e, (q + e) / 2]), np.array([(.2, -1, .3)] * 2), np.array([(.3, y * .5, 1), (-.8, y * .5, .4)]), 4.4, 1.7, '#78c860')
    if p.wind or p.hit: s.ball(b + d * 19, 2.4 + p.wind, '#fff8c0', 'glow', 12)
    for y in (-1, 1): s.ball(H(3, y * 3.5, .6), 1.8, '#1c4038', 'dark', 10, (1.1, .8, 1.1)); s.ball(H(3.4, y * 4.4, .2), 1.05, '#4cc88c', 'eye', 8); s.ball(H(2.8, y * 4.9, 1.4), .6, '#ffffff', 'eye', 7)
    [blossom(s, V3(X + 12.6, 0, z + 9.4) + q, r, (.3, -1, .3), c) for q, r, c in ((V3(-1.4, -6.4, 2), 3.2, '#ffb4c8'), (V3(3, -5.4, -3), 2.6, '#ffd0dc'))]; ringo(s, V3(X + 12.6, 0, z + 9.4), unit(V3(.7, 0, -.55)), V3(0, 1, 0), 6.1, .8, GOLD); s.gem((X + 17, 0, z + 5.6), 1.7, 4, '#7cf0b0', (1, 0, -.4))
    s.mark('head', hd); s.mark('mouth', nose)

@foe(76, foot=5, turn=-36, tilt=10)
def diva(s, p):
    """聖域の歌い手。桃色の花弁の衣をまとい、歌を奏でる花の歌姫"""
    X = -1 - p.wind * 3 + p.hit * 4 - p.hurt * 3; z = 3 + p.b * .5; ln = p.hit * 8 - p.wind * 8 - p.hurt * 6; M = lambda *q: c_at(X, z, ln, q); pk, dp, lt, sk = '#f48cb0', '#d8507c', '#ffd0dc', '#ffe8d4'; w = p.wave(.1); sn = math.sin(math.radians(ln)); gn = LEAF
    for i in range(9): a = 2 * math.pi * i / 9 + .2; b = V3(X + 9 * math.cos(a), 9 * math.sin(a), 2); s.cards(np.array([b]), np.array([(.3 * math.cos(a), .3 * math.sin(a), 1)]), np.array([(math.cos(a), math.sin(a), .22)]), 13, 5, (gn[0], gn[1])[i % 2], 'leaf')
    gown(s, [(11, 0), (9, 8), (4, 19)], 8, gn[1], c=(X, 0, z), lean=(sn * 19, 0), amp=.12)
    for j, (n, h, R, L, q) in enumerate(((9, 10, 5, 15, dp), (8, 15, 4, 14, pk), (7, 19, 3, 12, lt))): # 花弁の衣
        for i in range(n):
            a = 2 * math.pi * (i + j * .5) / n; b = M(R * math.cos(a), R * math.sin(a), h + 2.4); o = V3(math.cos(a), math.sin(a), 0); fl = .75 + .06 * p.wave(i * .2) + p.hit * .1; e = b + o * L * fl + V3(0, 0, -L * .72); m = b + o * L * .62 + V3(0, 0, -L * .16); sd = V3(-math.sin(a), math.cos(a), 0); W = 5.4 - j * .5
            pts = [b, m, e]; Q = curve(np.array(pts, float), 1., 6)[0]; T = np.linspace(0, 1, len(Q)); wd = W * np.sin(np.clip(T * .86 + .10, 0, 1) * math.pi) ** .7; V = np.concatenate([Q - sd * wd[:, None], Q + (o * .4 + V3(0, 0, .5)) * wd[:, None] * .5, Q + sd * wd[:, None]]); N = len(Q); F = np.array([(r * N + t, r * N + t + 1, (r + 1) * N + t + 1, (r + 1) * N + t) for r in range(2) for t in range(N - 1)]); C = np.tile(np.where((T > .8)[:, None], np.array(rgb(mix(q, '#ffffff', .45))), np.array(rgb(q))), (3, 1)); s.add(V, F, C, 'cloth')
    hs = [M(10 + p.hit * 5 - p.wind * 4, -13 - p.hit * 2, 27 + p.wind * 9 + p.hit * 4 + w), M(9 + p.hit * 6, 14, 30 + p.wind * 6 + p.hit * 3 - w)]; figure(s, M, (19, 30), pk, sk, hs, .92); blossom(s, M(5, 0, 28.6), 3, (1, 0, .3), '#ffffff')
    for y, h in zip((-1, 1), hs): a = M(.8, y * 6.2, 30); q = a * .3 + h * .7; d = unit(h - a); s.cards(np.array([q] * 4), np.array([d] * 4), np.array([V3(0, math.cos(t), math.sin(t)) - d * .9 for t in (0, 1.57, 3.14, 4.7)]), 5, 2.2, lt, 'leaf'); s.ball(a, 2.8, dp, 'cloth', 10)
    H = turned(M(1.6, 0, 42 + p.b * .3), -20, .94, -4 + p.hit * 4 - p.wind * 8); n0 = count(s); face(s, turned(M(1.6, 0, 42 + p.b * .3), -20, 1, -4 + p.hit * 4 - p.wind * 8), sk, '#3cb878', line='#5c1c3c', mouth='#c83c64', open_=.5 + p.hit * 1.1, shut=p.wind > 0); locks(s, turned(M(1.6, 0, 42 + p.b * .3), -20, 1, -4 + p.hit * 4 - p.wind * 8), ('#d86c94', '#f8a8c0', '#ffe0e8'), back=20, side=15, sway=p.t, spread=8)
    H = turned(M(1.6, 0, 42 + p.b * .3), -20, 1, -4 + p.hit * 4 - p.wind * 8); blossom(s, H(1, -6.4, 6.4), 6.4, H(.5, -1, .5) - H(0, 0, 0), '#ffffff', '#ffd84a', 6); blossom(s, H(2, 5.8, 7), 4.4, H(.6, .8, .6) - H(0, 0, 0), dp, '#ffe48a'); s.cards(np.array([H(-1, -7, 5), H(-2, -6, 8), H(0, 6.6, 6)]), np.array([H(.6, -1, .2) - H(0, 0, 0)] * 3), np.array([(-.8, -.4, -.6), (-1, -.2, .7), (-.6, .8, .3)]), 6, 2.4, gn[2])
    for i in range(4): t = (p.t + i / 4) % 1; a = i * 1.7 + 1; note(s, (X + 12 + 9 * math.cos(a) * (.6 + t * .6) + p.hit * 6, 17 * math.sin(a), 30 + t * 26), .9 + p.hit * .3, ('#ffe48a', '#ffb0d0')[i % 2])
    if p.hit: [s.cards(np.array([(X + 18 + i * 2.4, -10 + i * 4, 30 + 9 * math.sin(i * 2.))]), np.array([(.3, -1, .3)]), np.array([(math.cos(i), 0, math.sin(i))]), 4.6, 2.2, (pk, lt)[i % 2], 'leaf') for i in range(6)]
    s.mark('head', H(0, 0, 0)); s.mark('mouth', H(7, 0, -4))

@foe(92, foot=3, turn=-42, tilt=8)
def angel(s, p):
    """金環の御使い。白い翼と白い衣をまとい、金の環を従える御使い"""
    X = -1 - p.wind * 2 + p.hit * 4 - p.hurt * 4; z = 12 + p.b * 1.5; ln = p.hit * 9 - p.wind * 7 - p.hurt * 6; M = lambda *q: c_at(X, z, ln, q); wh, dn, sk = '#fbf6e8', '#c8bcd4', '#ffe4d0'; w = p.wave(.1); sn = math.sin(math.radians(ln)); ph = p.t * 2 * math.pi
    f = w * 5 + p.wind * 20 - p.hit * 8
    for y in (-1, 1): featherwing(s, M(-3, y * 3, 33), y, 34 + f, 30 if y < 0 else -4, 1.16, ('#fffaf0', '#c4b8d8', '#fff4d8', '#ffe8b0', GOLD), rim='#f4c868', res=.42); featherwing(s, M(-3, y * 3, 28), y, -24 + f * .6, 34 if y < 0 else 0, .8, ('#fffaf0', '#c4b8d8', '#fff4d8', '#ffe8b0', GOLD), rim='#f4c868', res=.42)
    hem = lambda A: 2.4 * np.sin(A * 6 + 1) + 1.4 * np.sin(A * 4 + ph); gown(s, [(12.4, -6), (11, 0), (8, 10), (4.6, 22)], 8, wh, c=(X - 1, 0, z), lean=(sn * 22 + 1, 0), hem=hem, amp=.17, ph=w * .5, tint=striped('#7cc8f0', .26, GOLD, GOLD, dn, 8)); gown(s, [(10, -4), (4.4, 16)], 8, '#9c8cb8', c=(X - 1, 0, z), hem=hem, amp=.12)
    hs = [M(10 + p.hit * 9 - p.wind * 9, -9 + p.wind * -10, 27 + p.wind * 14 + p.hit * 7), M(10 + p.hit * 4, 10 - p.hit * 1, 28 + p.wind * 8 + p.hit * 2)]; figure(s, M, (22, 34), wh, sk, hs, 1, arm=wh)
    ringo(s, M(.2, 0, 23), unit(M(1, 0, 0) - M(0, 0, 0)), V3(0, 1, 0), 4.9, 1.1, GOLD); s.gem(M(5.4, 0, 23), 1.8, 4, '#7ce0ff', (1, 0, 0)); s.lathe([(0, 2.4), (7.6, -2.4, GOLD), (8, -1.4, GOLD), (4.4, 2.8, wh), (3.4, 4.4, GOLD)], wh, 'cloth', M(.8, 0, 33.4), unit(M(0, 0, 1) - M(0, 0, 0)), 18)
    for y, h in zip((-1, 1), hs): a = M(.8, y * 6.4, 34); d = unit(h - a); L = np.linalg.norm(h - a); s.lathe([(2.4, L * .3, wh), (4.6, L * .72, wh), (5, L * .8, GOLD), (4.4, L * .84, GOLD), (3, L * .7, dn), (0, L * .6, dn)], wh, 'cloth', a, d, 14)
    H = turned(M(1.8, 0, 46.4 + p.b * .3), -20, 1, p.hit * 6 - p.wind * 6); face(s, H, sk, '#3c9cf0', line='#5c3424', mouth='#c8546c', open_=p.hit * .8, shut=p.hurt > 0); locks(s, H, ('#d8984c', '#f8cc6c', '#fff0b0'), back=17, side=11, sway=p.t, spread=6); s.tube([H(1 + 6 * math.cos(a), 7.6 * math.sin(a), 6 - .6 * math.cos(a)) for a in np.linspace(-1.9, 1.9, 11)], [.9] * 11, GOLD, 'gold', 6, 2); s.gem(H(7.2, 0, 5.6), 1.3, 3, '#7ce0ff', H(1, 0, .2) - H(0, 0, 0))
    ringo(s, H(-1, 0, 12.4), unit(H(1, 0, .18) - H(0, 0, 0)), V3(0, 1, 0), 6.6, 1.1, '#ffe070', 'glow') # 頭上の光輪
    o = M(6 + p.hit * 8, 0, 25 + p.wind * 6); e = 24 + p.wind * 3; ringo(s, o * .4 + M(0, 0, 22) * .6, unit(V3(1, 0, .34)), V3(0, 1, 0), e, 1.1, GOLD, n=41); [s.gem(o * .4 + M(0, 0, 22) * .6 + (unit(V3(1, 0, .34)) * math.cos(a) + V3(0, 1, 0) * math.sin(a)) * e, 1.8, 4.4, '#ffe48a', (0, 0, 1)) for a in np.arange(6) * math.pi / 3 + ph / 6]
    r = 5.4 + p.wind * 1.6 + p.hit * 2; q = hs[0] + V3(4 + p.hit * 3, -.6, 2.4); ringo(s, q, V3(.80, .60, 0), V3(0, 0, 1), r, 1.2, '#ffe070', 'glow'); s.ball(q, r * .4, '#fffbe0', 'glow', 10)
    s.mark('head', H(0, 0, 0)); s.mark('mouth', H(7, 0, -4))

@foe(122, foot=7, turn=-40, tilt=9, cx=2)
def phoenix(s, p):
    """金焔の霊鳥。燃え立つ翼と、長い飾り尾を持つ金色の霊鳥"""
    X = 2 - p.wind * 4 + p.hit * 8 - p.hurt * 5; z = 49 + p.b * 2.4 - p.wind * 4 - p.hit * 4; F = ('#e8482c', '#ffa02c', '#fff0a0'); og, rd, yl, wh = '#f88c28', '#d8402c', '#ffc83c', '#fff0b4'; ln = p.hit * 22 - p.wind * 8; M = lambda *q: c_at(X, z, ln, q); c = Clay(.48, 2)
    c.ball(M(0, 0, 0), (10.4, 8.4, 11.4), og); c.ball(M(4, 0, 1.4), (8, 7.4, 10), yl, k=1); hd = M(11 + p.hit * 3, 0, 23 - p.wind * 3); c.limb([M(2, 0, 6), M(5, 0, 13), M(7, 0, 18), hd - V3(1.4, 0, 1)], [8, 6, 4.9, 4.4], og); c.ball(hd, (5.8, 5.2, 5.2), og); k = s.clay(c)
    fur(s, k, 60, lambda v, n: (v[:, 2] > z + 4) * (v[:, 2] < hd[2] - 2), (-.5, 0, -1), 6.4, 2.2, yl, lift=.3); fur(s, k, 40, lambda v, n: (v[:, 2] < z + 6) * (n[:, 0] > .1), (-.3, 0, -1), 6.4, 2.4, wh, lift=.25)
    f = p.wave(.1) * 7 + p.wind * 12 - p.hit * 26
    for y in (-1, 1):
        lf, bk = 42 + f, (30 if y < 0 else 0) - p.hit * 14; o = M(-1, y * 6, 6); K = 1.72; U, V = frame(y, lf, bk); featherwing(s, o, y, lf, bk, K, (rd, '#a82c30', og, yl, wh), rim='#ff6a30', res=.6)
        for i, (u, v, q) in enumerate(((28, 2, 0), (27, -5, .3), (24, -9.4, .6), (19, -13, .1), (13, -15, .4), (7, -13.6, .8))): b = o + (U * u + V * v) * K; e = unit(U * (u - 9) + V * (v + 1)); t = p.wave(q) * .16; e2 = unit(e + V3(-.2, 0, .5 + t)); L = 11 + 3 * math.sin(i * 2.3) + p.wind * 3; fr = scr(s, 0, 0, 1); [s.tube([b - e * 5 + fr * g * 1.5, b + e * L * .3 * z + fr * g * 1.5, b + (e * .55 + e2 * .45) * L * .7 * z + fr * g * 1.2, b + (e * .3 + e2 * .7) * L * z + fr * g * .6], [2.6 * z, 3.1 * z, 1.8 * z, .1], h, 'fire', 8, 4) for g, (z, h) in enumerate(((1, F[0]), (.74, F[1]), (.46, F[2])))]
        s.tube([M(1, y * 4, -9), M(4 + p.hit * 9, y * 4.6, -15 + p.hit * 6)], [2.4, 1.6], '#c87828', 'horn', 8, 3); spikes(s, [M(4 + p.hit * 9, y * 4.6, -15 + p.hit * 6)] * 3, [(1, t * .6, -.7 + p.hit * .6) for t in (-1, 0, 1)], 6, 1.2, '#5c2c24', 'horn', .5)
        eye(s, hd + (3.2, y * 3.7, 1), 1.6, '#fffbe0', '#8c1c24', side=y * .8, size=.45)
    for i, (y, L, a) in enumerate(((-7, 34, .5), (0, 40, .3), (7, 34, .5), (-3.6, 28, .1), (3.6, 28, .1))): # 飾り尾
        w = p.wave(i * .17) * 3; P = [M(-7, y * .4, -6), M(-14, y * .8 + w * .2, -13), V3(X - 19 - L * .22, y * 1.3 + w * .6, z - 22 - L * .12), V3(X - 17 - L * .5 - w * .4, y * 1.6 + w, z - 18 - L * .42 + a * 24)]; Q = s.tube(P, [3, 2.4, 1.8, 1.2], [og, rd, og, yl], 'fur', 8, 5); D = unit(np.gradient(np.array(Q), axis=0)); idx = np.arange(3, len(Q)); [s.cards(np.array(Q)[idx], np.tile((.3, -1, .2), (len(idx), 1)), D[idx] * .8 + V3(0, 0, sg * .7), 5.4, 1.5, (og, yl)[i % 2], 'skin', shape='feather') for sg in (-1, 1)]; e = Q[-1]; s.ball(e, 3.4, rd, 'fur', 12); s.ball(e + (.8, -1.6, .4), 2.4, '#ffe070', 'glow', 10); s.ball(e + (1, -3, .6), 1.2, '#3cc8c0', 'gem', 8); flame(s, e + V3(0, 0, 2), 9, 2.4, F, p.t * 2 + i * .2, -.4)
    for i, (dx, h) in enumerate(((-.9, 13), (-.5, 15), (-.1, 13))): b = hd + V3(-1.4 + i * 1.4, 0, 4); e = b + V3(dx * h, 0, h * .8); s.tube([b, b * .5 + e * .5 + V3(-1, 0, 2), e], [1, .8, .6], yl, 'fur', 6, 3); s.ball(e, 1.9, '#fff0a0', 'glow', 10); flame(s, e, 6, 1.6, F, p.t * 2 + i * .3, -.3) # 冠羽
    j = p.hit * 2.6 + p.wind * 1.2; s.tube([hd + (4, 0, .4), hd + (8.4, 0, .4), hd + (11, 0, -1.4), hd + (10.8, 0, -4.4)], [3.2, 2.5, 1.5, .3], '#fff0c8', 'horn', 10, 4); s.tube([hd + (4, 0, -2), hd + (8, 0, -2.8 - j)], [2, .6], '#e8a848', 'horn', 8, 2)
    for i in range(8): t = (p.t + i * .37) % 1; a = i * 2.4; s.ball((X + 34 * math.cos(a), 28 * math.sin(a), z - 26 + t * 64), 1.5 * (1 - t * .6), F[1 + i % 2], 'fire', 7)
    s.mark('head', hd); s.mark('mouth', hd + (10, 0, -3))

@foe(118, foot=11, turn=-38, tilt=9, cx=1)
def colossus(s, p):
    """白亜の大守護者。胸に翠の核を宿し、大槌を構える、白い石と金の巨像"""
    B = p.b * .7; X = -5 - p.wind * 4 + p.hit * 6 - p.hurt * 4; ln = p.hit * 13 - p.wind * 9 - p.hurt * 6; z = 32 + B - p.hit * 2; wh, sh, dk, gd, cr = '#f0ece0', '#c4c0c4', '#8c8ca0', GOLD, '#5cf0a4'; M = lambda *q: c_at(X, z, ln, q); W = dict(mat='stone'); c = Clay(.52, 1)
    for y in (-1, 1):
        fx = X + (7 + p.hit * 4 if y < 0 else -7 - p.hit * 2); kn = V3(X * .4 + fx * .6 + 2, y * 11, 18); c.rod((X, y * 7.4, z - 2), kn, 5.4, 4.8, sh, group=1 + (y > 0), **W); c.rod(kn + (0, 0, -3), (fx, y * 11.4, 6), 5.6, 7.4, wh, group=3 + (y > 0), **W); c.box((fx + 2, y * 11.4, 3), (9, 6.4, 3), wh, r=2, group=3 + (y > 0), k=.8, **W); c.ball(kn + (2.4, 0, 1), (4.6, 5, 5), gd, mat='gold', group=5 + (y > 0)); c.ring((fx, y * 11.4, 7), 7, 1.2, gd, mat='gold', group=7)
    c.push((X, 0, z), ry=ln); c.box((0, 0, 1), (7.4, 9.4, 5.4), sh, r=3, group=9, **W); c.box((0, 0, 19), (11, 17, 11), wh, r=5, group=10, **W); c.box((0, 0, 6.4), (8.4, 11.4, 2.2), gd, r=1.4, mat='gold', group=11); c.box((6.4, 0, 21), (6, 12.4, 7.4), sh, r=3, group=12, **W); c.ball((11.6, 0, 20.4), (5, 7.2, 7.2), '#2c4450', cut=True, group=12, k=.6); c.ball((11.6, 0, 20.4), (7, 7.2, 7.2), '#2c4450', cut=True, group=10, k=.6); c.box((0, 0, 30), (8, 12, 2), gd, r=1.2, mat='gold', group=13)
    for y in (-1, 1): c.box((-1, y * 19.4, 26), (9, 7.4, 7.4), wh, r=3.4, rx=y * 14, group=14 + (y > 0), **W); c.box((-1, y * 20.4, 20.4), (9.4, 7.8, 1.5), gd, r=1, rx=y * 14, mat='gold', group=16 + (y > 0))
    c.pop(); hd = M(5, 0, 38 + B * .3); h = Clay(.45, .8); h.push(hd, ry=ln * .6); h.box((0, 0, 0), (6.4, 6, 6.8), wh, r=2.6, **W); h.box((5.4, 0, -1), (2.2, 2, 5), sh, r=1, k=.5, **W); h.box((5.4, 0, 1.2), (3, 5.2, 1.1), '#243440', r=.3, cut=True, k=.2); h.box((0, 0, 5), (7, 6.6, 1.2), gd, r=.8, mat='gold', group=1); h.pop()
    def rock(v, n, q): r = np.where((np.abs(noise3(v * .10, 9) - .5) < .010)[:, None], np.array(rgb('#9c98a8')), q); return np.where(same(q, wh) | same(q, sh), r, q)
    a0 = math.radians(-64 + p.wind * 194 + p.hit * 52 - p.hurt * 8 + p.b * 1.2); d = unit(V3(math.cos(a0), -.05, math.sin(a0))); g0 = M(17 + p.hit * 6 - p.wind * 7, -18, 1 + p.wind * 25 + p.hit * 6); g1 = g0 - d * 15 + V3(0, 9, 0); d = unit(g0 - g1)
    for y, g in ((-1, g0), (1, g1)): a = M(-1, y * 20.4, 21); e = a * .5 + g * .5 + V3(-3, y * 4, -4); c.rod(a, e, 4.6, 4.2, sh, group=18 + (y > 0), **W); c.ball(e, 4.6, gd, mat='gold', group=20); c.rod(e, g, 4.8, 6, wh, group=21 + (y > 0), **W); c.box(g, (5.4, 5, 5), sh, r=2.4, group=23 + (y > 0), **W)
    k = s.clay(c, tint=rock); s.clay(h, tint=rock); q = M(10.6, 0, 20.4); g = p.wind * .8 + p.hit * .5; s.ball(q - V3(1, 0, 0), 5.8 + p.b * .3 + g, '#2cb87c', 'gem', 18); s.ball(q + V3(1.8, -1, 0), 4 + g, cr, 'glow', 14); s.ball(q + V3(3.4, -2, .4), 2 + g * .6, '#f0fff4', 'glow', 10); ringo(s, M(12, 0, 20.4), V3(0, 1, 0), unit(M(0, 0, 1) - M(0, 0, 0)), 7.6, 1.2, gd)
    for y in (-1, 1): s.ball(hd + (6, y * 2.7, 1.2), 1.4 + p.wind * .4, cr, 'eye', 10); s.tube([M(-4, y * 12, 30.6), hd + (-6, y * 9, 4), hd + (-5, y * 12, 13), hd + (-1, y * 11, 20)], [2.6, 2.2, 1.6, .3], '#d8c49c', 'wood', 8, 4); s.tube([hd + (-5.6, y * 10.4, 8), hd + (-1, y * 15, 11), hd + (1, y * 16, 15)], [1.6, 1.2, .2], '#d8c49c', 'wood', 7, 3); s.cards(np.array([hd + (-1, y * 11, 19), hd + (1, y * 16, 14.4), hd + (-5, y * 12, 13), hd + (-6, y * 9, 5)]), np.array([(.2, -1, .4)] * 4), np.array([(.3, y * .3, 1), (.7, y * .6, .6), (-1, y * .2, .5), (-.8, y, 0)]), 6.4, 2.4, np.array([rgb(LEAF[i]) for i in (2, 1, 1, 0)]))
    s.gem(hd + (6.6, 0, 6.4), 2, 7, cr, (.2, 0, 1))
    # 大槌
    u = unit(np.cross(d, (0, 1, 0))); top = g0 + d * 27; s.tube([g1 - d * 8, top], [2.1, 2.1], '#d8c49c', 'wood', 10, 2); s.ball(g1 - d * 9, 3.4, gd, 'gold', 12); m = Clay(.5, .8); a1 = math.degrees(math.atan2(d[2], d[0])); m.push(top, ry=-a1); m.box((0, 0, 0), (7.4, 7.4, 13), wh, r=2, **W); m.box((0, 0, 9), (8.4, 8.4, 2), gd, r=1, mat='gold', group=1); m.box((0, 0, -9), (8.4, 8.4, 2), gd, r=1, mat='gold', group=1); m.pop(); s.clay(m, tint=rock); s.gem(top + V3(0, -7.4, 0), 3.2, 5, cr, (.3, -1, .1))
    vine(s, [M(-8, -13, 32), M(4, -17, 31), M(9.6, -13, 24), M(9, -14, 14), M(5, -12, 6)], 1.2, '#5c7c48', LEAF[1], 9, 5, 2, 4); moss(s, k, 70, lambda v, n: (n[:, 2] > .7) * (fbm3(v * .12, 3) > .47), LEAF, 3.2, 1.4); s.mark('head', hd)

def drake(s, hd, yaw, pitch, k, cols, op, fin, ey, breath=None):
    """竜の頭。cols は (地, 腹, 影)、fin は結晶の角の色、op は口の開き（度）"""
    md, lt, dk = cols; H = turned(hd, yaw, k, pitch); c = Clay(.5, 1.6 * k); j = math.radians(6 + op); c.ball(H(0, 0, 0), np.array((5, 4.6, 4.2)) * k, md, mat='scale'); c.rod(H(2, 0, 0), H(10.4, 0, -.8), 3.4 * k, 2.3 * k, md, mat='scale', k=1.4 * k); q = lambda r, h: H(.6 + r * math.cos(j), 0, -2.4 + h - r * math.sin(j)); c.rod(H(.6, 0, -2.4), q(9.4, 0), 2.6 * k, 1.5 * k, lt, k=.4); c.rod(H(3, 0, -2), q(8.6, 1), 1.5 * k, 1. * k, '#c04468', k=.1); [c.ball(H(11, y * 1.5, .9), .9 * k, dk, k=.4) for y in (-1, 1)]; [c.rod(H(-.4, y * 3, 2.7), H(5, y * 2.2, 1.8), 1.3 * k, .7 * k, dk, mat='scale', k=.5) for y in (-1, 1)]; s.clay(c); up = unit(H(0, 0, 1) - hd); bk = unit(H(-1, 0, .7) - hd)
    for y in (-1, 1):
        s.ball(H(3, y * 3.3, 1), 1.35 * k, ey, 'eye', 10, (1.1, .9, .8)); s.ball(H(3.7, y * 3.9, 1), .55 * k, '#101828', 'dark', 7); s.gem(H(-3.4, y * 2.6, 5), 1.7 * k, 13 * k, fin, bk + V3(0, y * .25, 0)); s.gem(H(-3, y * 4.8, 1), 1.2 * k, 8 * k, fin, bk * .8 + V3(0, y * .7, -.2))
        spikes(s, [H(x, y * (2.3 - x * .07), -2.2) for x in (5, 7.4, 9.8)], -up, 2.6 * k, .7 * k, '#f8fbff'); spikes(s, [q(x, .8) + (H(0, y * 1.6, 0) - hd) for x in (4.4, 6.6, 8.6)], up, 2 * k, .6 * k, '#f8fbff')
    if breath: s.ball(H(11, 0, -2.4 - op * .04), 2.6 * k, breath, 'glow', 10)
    return H
@foe(118, foot=9, turn=-34, tilt=10, cx=1)
def hydra(s, p):
    """晶鱗の多頭竜。結晶の鱗と角に覆われた、五つの頭を持つ竜"""
    B = p.b * .6; X = -8 - p.wind * 4 + p.hit * 4 - p.hurt * 4; md, lt, dk, cy, vi = '#3c9cb0', '#d8f0e4', '#24607c', '#a4f0ff', '#c4a4ff'; z = 21 + B; c = Clay(.55, 2.6); S = dict(mat='scale')
    c.ball((X - 4, 0, z), (19, 14, 15), md, **S); c.ball((X + 9, 0, z + 5), (12, 12, 13), md, **S); c.ball((X + 14, 0, z + 1), (9, 10, 12), lt, k=1.4)
    for y in (-1, 1):
        st = p.hit * 5 * (y < 0); c.limb([(X + 10, y * 10, z), (X + 14 + st, y * 15, z - 9), (X + 15 + st, y * 15.4, 5)], [7.4, 5, 4.2], md, **S); c.ball((X + 17 + st, y * 15.4, 3), (6.4, 5.4, 3.2), md, **S); c.limb([(X - 13, y * 9, z - 2), (X - 9, y * 15, z - 11), (X - 14, y * 15.6, 5)], [9, 6, 4.4], md, **S); c.ball((X - 11, y * 15.6, 3), (6.6, 5.4, 3.2), md, **S); spikes(s, [(X + x + 5 + st * (x > 0), y * 15.4 + t * 3.2, 2.4) for x in (17, -11) for t in (-1, 0, 1)], (1, 0, -.25), 4.4, 1.3, cy, 'gem')
    w = p.wave(.2) * 4; c.limb([(X - 18, 0, z), (X - 31, w * .3, z - 7), (X - 40, w * .8, z - 6), (X - 45, w * 1.2, z + 3), (X - 43, w * 1.4, z + 12)], [9, 6, 4.2, 2.8, 1], md, **S)
    # 五本の首
    A = [(-17, 26, 29, -28, 0), (17, 31, 36, 10, 1), (-16, 10, 53, -26, 2), (8, 17, 62, 0, 3), (5, 35, 13, -10, 4)]; hs = []
    for i, (y, x, h, yaw, j) in enumerate(A):
        q = p.wave(i * .21); go = p.hit * (9 if i in (0, 4) else 5 if i == 2 else 2); up = p.wind * (6 if i in (2, 3) else -2); hd = V3(X + x + q * 1. + go - p.wind * 4, y + q * .6, z + h - 4 + q * 1.2 + up - go * .5); b = V3(X + 9, y * .45, z + 9 - (i == 4) * 4); m1 = V3(X + 13 + (x - 15) * .3, y * .8, z + 9 + (h - 9) * .42); m2 = V3(X + x - 7.4 + go * .5, y * 1.0, z + h - 5 + up * .8 + q); c.limb([b, m1, m2, hd - V3(1.4, 0, .6)], [7.4, 5.4, 4.4, 4], md, **S); hs.append((hd, yaw, i, [b, m1, m2]))
    def scales(v, n, q): f = (np.sin(v[:, 0] * 1.05 + v[:, 2] * 1.05) * np.sin(v[:, 0] * 1.05 - v[:, 2] * 1.05) > .45); d = shade(v, 4, 60, (dk, md, md, '#5cbcc4'), .1); return np.where(same(q, md), np.where(f[:, None], d * .82, d), q)
    k = s.clay(c, tint=scales)
    for hd, yaw, i, N in hs: Q = curve(np.array(N + [hd], float), 1., 5)[0]; idx = range(4, len(Q) - 3, 3); [s.gem(Q[t] + V3(-4.2, 0, 3), 1.5, 6.4, (cy, vi)[t % 2], (-.7, 0, .8)) for t in idx]; drake(s, hd, yaw, p.hit * 6 - p.wind * 16 * (i in (2, 3)), 1.12 if i in (0, 4) else 1., (md, lt, dk), p.hit * 34 + p.wind * 26 * (i in (2, 3, 0)) + p.hurt * 14 + 4, (cy, vi, cy, vi, cy)[i], ('#ffd84a', '#ff7a5c', '#8af8ff', '#ffd84a', '#ffd84a')[i], ({0: '#d0f8ff', 2: '#ffb04a', 3: '#d0f8ff'}.get(i) if p.wind else None))
    R = np.random.RandomState(5)
    for i in range(13): t = i / 12; x = X + 5 - t * 27; y = R.uniform(-8, 8) * (1 - t * .5); s.gem((x, y, z + 13.6 - 6 * abs(t - .3) - abs(y) * .4), R.uniform(2, 3.4), R.uniform(9, 17) * (1 - t * .4), (cy, '#e4fcff', vi)[i % 3], (-.5, y * .06, 1)) # 背の結晶
    for t in np.linspace(.1, .9, 5): a = curve(np.array([(X - 22, 0, z + 5), (X - 33, w * .4, z - 1), (X - 42, w, z + 1), (X - 45, w * 1.2, z + 8)], float), 1., 6)[0]; q = a[int(t * (len(a) - 1))]; s.gem(q, 1.8, 7, (cy, vi)[int(t * 5) % 2], (-.6, 0, .8))
    s.gem((X - 43, w * 1.4, z + 9), 3, 12, cy, (.2, 0, 1)); s.mark('head', hs[0][0]); s.mark('mouth', hs[0][0] + V3(12, 0, -3))

@foe(118, foot=4, turn=-42, tilt=8, cx=2)
def seraph(s, p):
    """樹翼の熾天。若葉の六枚の翼を広げ、白枝の槍を構える熾天使"""
    X = -2 - p.wind * 3 + p.hit * 5 - p.hurt * 4; z = 11 + p.b * 1.2; ln = p.hit * 11 - p.wind * 7 - p.hurt * 6; M = lambda *q: c_at(X, z, ln, q); wh, dn, sk, gd = '#f8f4e4', '#b8c4b8', '#ffe4d0', GOLD; w = p.wave(.1); sn = math.sin(math.radians(ln)); ph = p.t * 2 * math.pi; first = count(s); q = min(1, p.wind + p.hit)
    W1, W2 = (LEAF[1], LEAF[0], '#78c860', LEAF[2], '#f0e8a0'), ('#e8c048', '#a87c30', '#d8d870', LEAF[2], '#fff8d0'); f = w * 5 + p.wind * 16 - p.hit * 8
    for y in (-1, 1): b = (26 if y < 0 else -16) - p.hit * 8; featherwing(s, M(-4, y * 3, 35), y, 64 + f, b, 1.04, W1, rim=gd, res=.42); featherwing(s, M(-3.4, y * 3, 32), y, 22 + f * .8, b + 4, 1.18, W2, rim=LEAF[1], res=.42); featherwing(s, M(-3, y * 3, 27), y, -26 + f * .5, b + 8, 1.0, W1, rim=gd, res=.42)
    hem = lambda A: 2.6 * np.sin(A * 6 + 1) + 1.6 * np.sin(A * 4 + ph); gown(s, [(13, -6), (11.6, 0), (8.4, 10), (4.8, 22)], 8, wh, c=(X - 1, 0, z), lean=(sn * 22 + 1, 0), hem=hem, amp=.18, ph=w * .5, tint=striped(LEAF[1], .24, gd, gd, dn, 8)); gown(s, [(10.4, -4), (4.6, 16)], 8, '#5c8068', c=(X - 1, 0, z), hem=hem, amp=.12)
    h0 = M(4 + p.hit * 13 - p.wind * 5, -15 + p.hit * 5, 24 + p.wind * 9 + p.hit * 4); h1 = M(10 + p.hit * 1, 9.6, 27 + p.hit * 2 + p.wind * 3); figure(s, M, (22, 34), wh, sk, (h0, h1), 1, arm=wh); c = Clay(.4, .8); G = dict(mat='gold')
    c.push((X, 0, z), ry=ln); c.ball((1.6, 0, 31.4), (4.6, 6.8, 4), gd, **G); c.ball((1, 0, 27), (4.4, 5, 3.4), wh, mat='steel', group=1); c.ring((.2, 0, 23), 4.9, 1.2, gd, group=2, **G); [c.box((3.4 - abs(y) * .1, y * 3.4, 19.4), (2, 2.6, 4), wh, r=1, rx=y * -10, mat='steel', group=3 + (y > 0)) for y in (-1, 1)]; [c.ball((0, y * 8, 34.4), (3.8, 3.6, 3.2), gd, group=5 + (y > 0), **G) for y in (-1, 1)]; c.pop(); s.clay(c); s.gem(M(6.2, 0, 31.4), 2, 4.6, '#5cf0a4', (1, 0, 0))
    for y, h in zip((-1, 1), (h0, h1)): a = M(.8, y * 6.4, 34); e = a * .45 + h * .55 + V3(-1, y * 1.4, -2); s.tube([e * .7 + h * .3, h * .92 + e * .08], [2.3, 2.5], gd, 'gold', 10, 2)
    H = turned(M(1.8, 0, 46.4 + p.b * .3), -20, 1, p.hit * 6 - p.wind * 6); face(s, H, sk, '#2cb87c', line='#3c3c2c', mouth='#b85464', open_=p.hit * .8); locks(s, H, ('#9cb48c', '#e0ecc0', '#fbfff0'), back=30, side=13, sway=p.t, spread=8)
    s.tube([H(1 + 6 * math.cos(a), 7.6 * math.sin(a), 6.2 - .6 * math.cos(a)) for a in np.linspace(-2, 2, 13)], [1.1] * 13, gd, 'gold', 7, 2); s.gem(H(7.4, 0, 6), 1.6, 4, '#5cf0a4', H(1, 0, .3) - H(0, 0, 0))
    for y in (-1, 1): s.tube([H(-.6, y * 7, 6.4), H(-3, y * 10, 9), H(-2, y * 11, 14)], [1.3, 1, .2], '#f4ecd0', 'horn', 7, 4); s.tube([H(-2.6, y * 9.4, 8.6), H(1, y * 11.4, 10.4)], [.9, .2], '#f4ecd0', 'horn', 6, 3); s.cards(np.array([H(-2, y * 11, 13), H(1, y * 11.4, 10), H(-2.6, y * 9, 8)]), np.array([(.2, -1, .4)] * 3), np.array([(.2, y * .3, 1), (.7, y * .4, .6), (-1, y * .4, .3)]), 4.6, 1.8, LEAF[2])
    o = H(-7, 0, 5); U, V = V3(0, 1, 0), unit(H(-.1, 0, 1) - H(0, 0, 0)); ringo(s, o, U, V, 13.4, .9, '#ffe070', 'glow', 41); [s.tube([o + (U * math.cos(a) + V * math.sin(a)) * 13.6, o + (U * math.cos(a) + V * math.sin(a)) * (17.4 + (i % 2) * 2)], [1.1, .1], '#ffe070', 'glow', 6, 2) for i, a in enumerate(np.linspace(-.5, math.pi + .5, 11))] # 後光
    d = unit(V3(-.10 + p.hit * 1.3 - p.wind * .1, -.24 + p.hit * .12, 1 - p.hit * .92 + p.wind * .1)); t0, t1 = h0 - d * (24 - p.hit * 4), h0 + d * (21 + p.hit * 3); s.tube([t0, t1], [1.1, 1.1], '#f4ecd0', 'bone', 8, 2); s.ball(t0, 1.9, gd, 'gold', 10); e = unit(np.cross(d, (.5, .8, 0) if p.hit < 1 else (0, 1, 0)))
    s.slab([t1 + e * 3.2 + d * 3, t1 + d * 16, t1 - e * 3.2 + d * 3, t1 - d * 1], 1.2, '#9af8c0', 'gem', n=unit(np.cross(d, e))); [s.tube([t1 - d * 1, t1 + e * g * 5 + d * 1, t1 + e * g * 5.4 + d * 7], [1.5, 1.3, .2], gd, 'gold', 7, 4) for g in (-1, 1)]; s.ball(t1, 2.1, gd, 'gold', 10); s.cards(np.array([t1 - d * 4] * 2), np.array([unit(np.cross(d, e))] * 2), np.array([e - d * .5, -e - d * .5]), 7, 2.2, LEAF[2])
    if q: s.ball(t1 + d * (16 if p.hit else 8), 3 + p.wind * 1.4, '#f0fff0', 'glow', 12)
    Z = zoom(s, first, (X, 0, 8), 1.2)
    for i in range(6): t = (p.t + i / 6) % 1; a = i * 2.1; s.cards(np.array([(X + 40 * math.cos(a), 30 * math.sin(a), 84 - t * 60)]), np.array([(.3, -1, .3)]), np.array([(math.cos(t * 6 + i), 0, math.sin(t * 6 + i))]), 5, 2, LEAF[1 + i % 2]) # 舞う若葉
    s.mark('head', Z(H(0, 0, 0))); s.mark('mouth', Z(H(7, 0, -4)))
