# 召喚獣11体（サモナーのスキル）。敵と同じ形式で出力し、画面では左右を反転して味方の側に描く。性能は js/skills-more.js、名称は js/spirits.js
import math
import numpy as np
from kit3 import *
from clay import Clay
from foe import foe
from parts import *

GOLD, SKIN = '#ffd05a', '#ffd9bc'
def quad(c, X, z, hz, o, p, md, dk, fr=9., bk=-9., w=4., r=(4., 2.4, 1.7), paw=2.7, step=5.):
    """四つ足の脚。fr と bk は前脚と後脚の位置、w は左右の幅"""
    for y in (-1, 1):
        st = p.hit * step * (1 if y < 0 else .3); f = X + fr + y * 1.4; c.limb([(f, y * w, hz - 2), (f - 1 + st * .4, y * (w + .6), hz * .52), (f + st, y * (w + .6), 2.4)], r, [md, dk]); c.ball((f + 1.2 + st, y * (w + .6), 1.5), (paw, paw * .8, 1.6), dk)
        b = X * .6 + bk - y * 1.4; c.limb([(b, y * w * .9, z - 1), (b + 3, y * (w + .6), z * .58), (b - 2.4, y * (w + .6), z * .3), (b - .6, y * (w + .6), 2.2)], [r[0] * 1.25, r[1] * 1.15, r[2], r[2]], [md, dk]); c.ball((b + .8, y * (w + .6), 1.5), (paw, paw * .8, 1.6), dk)
def maiden(s, p, X, z, dress, hair, eyec, skin=SKIN, arm=None, sleeve=None, hairlen=9., style=0):
    """上半身が人の姿の精霊。z は腰の高さ。頭の中心を返す"""
    B = p.b * .4; c = Clay(.26, 1.); hd = V3(X + 1.4 + p.hit * 1.6 - p.wind * 1.4 - p.hurt * 2, 0, z + 14.6 + B); c.rod((X, 0, z), (X + .3, 0, z + 5), 2.2, 2.9, dress, mat='cloth'); c.ball((X + .9, 0, z + 5.4), (2.7, 3.1, 2.2), dress, mat='cloth'); c.rod((X + .4, 0, z + 7), hd - (0, 0, 3), 1.2, 1.2, skin, mat='face', group=1); c.ball(hd, (5, 4.9, 4.9), skin, mat='face', group=1)
    for y in (-1, 1):
        a = arm or ((3.4, 4.6, 3.6), (7.4, 3.4, 4.6)); up = p.hit * 3.4 - p.wind * 1.5; e = V3(X + a[0][0] + p.hit * 1.4, y * a[0][1], z + a[0][2] + up * .4); q = V3(X + a[1][0] + p.hit * 3 - p.wind * 3, y * a[1][1], z + a[1][2] + up); c.rod((X + .4, y * 2.9, z + 6.4), e, 1.3, 1.15, sleeve or skin, mat='cloth' if sleeve else 'face', group=2 + y); c.rod(e, q, 1.15, 1.05, skin, mat='face', group=2 + y); c.ball(q, 1.25, skin, mat='face', group=2 + y)
    s.clay(c); d, m, l = hair; h = Clay(.28, 1.2); h.ball(hd + (-.9, 0, 1.1), (5.5, 5.6, 5.1), m, mat='hair'); h.ball(hd + (5, 0, -2.2), (4.6, 4.3, 4.8), m, cut=True, k=.5); s.clay(h)
    for k, y in enumerate((-3, -1.2, .7, 2.6)): s.tube([hd + (2.6, y, 4), hd + (5, y * 1.12, 2.6), hd + (5.1, y * 1.3, .3)], [1.2, 1.3, .2], [m, l], 'hair', 7, 3)
    f, q = -p.hit * 3 + p.wind * 2, p.wave(.2) * 1.2
    for y in (-3, -1, 1, 3): s.tube([hd + (-2.8, y, 3), hd + (-5.6 + f * .3, y * 1.2, -1.6), hd + (-5.4 + f + q * .5, y * 1.25 + q * .3, -hairlen * .7), hd + (-4 + f * 1.4 + q, y * 1.1, -hairlen)], [1.5, 1.8, 1.5, .2], [m, l if y < 0 else m, d], 'hair', 8, 6)
    for y in (-1, 1): s.ball(hd + (4.5, y * 1.95, -.5), 1.15, eyec, 'eye', 9, (.6, .75, 1.15)); s.ball(hd + (4.95, y * 2.1, -.6), .6, '#20182c', 'dark', 7, (.5, .8, 1.1)); s.tube([hd + (.2, y * 4.7, 1.4), hd + (.7, y * 5.3, -2), hd + (.4, y * 4.8, -5.6)], [1, 1.05, .2], [m, l], 'hair', 7, 4)
    return hd

def spirit(size, **o):
    """召喚獣の登録。敵と名前が重ならないよう、id の先頭に spirit. を付け、assets/spirits/ に出力する"""
    def f(fn): FOES['spirit.' + fn.__name__] = (fn, size, {**o, 'dir': 'spirits'}); return fn
    return f

@spirit(64, foot=5, turn=-32, tilt=13, cx=0)
def salamander(s, p):
    """火の精霊。背と尾に炎をまとった、赤い火蜥蜴"""
    X = -p.wind * 3 + p.hit * 4 - p.hurt * 3; z = 10 + p.b * .4; md, dk, lt = '#e2502c', '#9c2a30', '#ffc65a'; c = Clay(.32, 1.6)
    c.ball((X + 5, 0, z + 1), (7, 5.6, 5.4), md); c.ball((X * .7 - 5, 0, z), (7.6, 5.6, 5.2), md); c.ball((X + 1, 0, z - 2.4), (10, 4.4, 3.6), lt, k=.6); hd = V3(X + 14 + p.hit * 2, 0, z + 7 + p.b * .4 - p.wind * 3 + p.hit); c.rod((X + 8, 0, z + 2), hd, 4.8, 4.2, md); c.ball(hd, (5, 5, 4.2), md)
    j = math.radians(10 + p.hit * 34 + p.wind * 6); D = V3(math.cos(j), 0, -math.sin(j)); c.rod(hd + (2, 0, .2), hd + (8.4, 0, .4), 3.5, 2.4, md, k=1.2); c.rod(hd + (1, 0, -2.2), hd + (1, 0, -2) + D * 7, 2.6, 1.7, lt, k=.6); c.rod(hd + (2, 0, -1.4), hd + (1.4, 0, -1.2) + D * 6, 1.4, .9, '#7a1c2c', k=.1)
    quad(c, X, z, z, 0, p, md, dk, 7, -8, 5.4, (3.2, 2.3, 1.7), 2.7, 4); w = p.wave(.1) * 1.6; T = c.limb([(X * .7 - 11, 0, z), (-17, w * .3, z - 2.6), (-23, w, z + 1), (-24, w * 1.4, z + 8)], [4.2, 3, 2.2, 1.2], [md, dk])
    s.clay(c, tint=lambda v, n, q: np.where((np.abs(q - np.array(rgb(md))).sum(1) < .05)[:, None] & ((np.abs((v[:, 0] + 40) % 5 - 2.5) < .8) & (v[:, 2] > z + 1))[:, None], np.array(rgb(dk)), q))
    F = ('#e2381c', '#ff9a2c', '#fff0a0')
    for i, (x, h) in enumerate(((X + 8, 9), (X + 2, 13), (X * .8 - 4, 12), (X * .7 - 9.6, 8))): flame(s, (x, 0, z + 4), h + p.wind * 2, 3.4, F, p.t + i * .27, -.18)
    flame(s, T[-1] + V3(0, 0, -1), 13 + p.wind * 4, 4.6, F, p.t + .5, -.1); [eye(s, hd + (2.6, y * 3.7, 2.2), 1.5, '#fff27a', side=y) for y in (-1, 1)]; [flame(s, hd + (-3, y * 3.4, 2), 6, 1.8, F[1:], p.t + .3 * y, -.6) for y in (-1, 1)]
    if p.hit: flame(s, hd + D * 8 + V3(1, 0, -1), 6, 2.6, F, .3, .9)
    s.mark('head', hd + (2, 0, 0)); s.mark('mouth', hd + (9, 0, -1))

@spirit(60, foot=8, turn=-54, tilt=8)
def undine(s, p):
    """水の精霊。下半身が渦を巻く水になった、青い髪の乙女"""
    X = p.hit * 2 - p.hurt * 2 - p.wind; z = 23 + p.b * 1; W = ('#2458b0', '#4c9cf0', '#a8e8ff'); a = p.wave(0) * .8
    s.tube([(X, 0, z + 2), (X - 1.6, a, z - 5), (X + 2.4, -2 - a, z - 11), (X - 2 + a, 1, z - 17), (X - 9, 3 + a, z - 19), (X - 14, 1, z - 14 + a), (X - 13, -1, z - 9 + a)], [3, 5.2, 5.4, 4.6, 3.4, 2.2, .3], [W[1], W[1], W[2], W[1], W[0]], 'gem', 12, 7)
    for k, (r, h, ph) in enumerate(((8.6, z - 6, 0), (10.6, z - 13, .4))): A = np.linspace(0, 4.4, 12) + ph * 6 + 2 * math.pi * p.t; s.tube([(X + math.cos(t) * r, math.sin(t) * r * .8, h - i * .35) for i, t in enumerate(A)], [.2] + [1.15] * 10 + [.2], [W[2], '#ffffff', W[1]], 'gem', 7, 3)
    hd = maiden(s, p, X, z, '#5cb4f4', ('#1c3c90', '#3c78dc', '#9cd8ff'), '#2c6cd0', '#e4f0ff', hairlen=15); c = Clay(.26, .8); c.ring((X + .4, 0, z + .4), 2.9, .9, GOLD, mat='gold', group=1); s.clay(c)
    A = np.linspace(-1.7, 1.7, 9); s.tube([hd + (4.9 * math.cos(t) - .4, 5 * math.sin(t), 3) for t in A], .55, GOLD, 'gold', 6, 2); s.gem(hd + (5, 0, 3), .9, 2.8, '#a8f4ff', (.3, 0, 1), 6)
    for y in (-1, 1): s.cards([hd + (-1.4, y * 5, .6)], [(0, y, .2)], [(-.8, y * .9, .5)], 6.4, 2.2, W[2]); q = V3(X + 9 + p.hit * 6, y * 8, z + 10 + p.wave(.3 * y) * 1.4); s.ball(q, 1.7 + p.hit, W[1], 'gem', 12); s.ball(q + (.6, -.6, .6), .6, '#ffffff', 'glow', 7)
    s.mark('head', hd); s.mark('mouth', (X + 11, 0, z + 6))

@spirit(56, foot=10, turn=-52, tilt=8)
def sylph(s, p):
    """風の精霊。4枚の透けた翅と、若葉の衣をまとった妖精"""
    X = p.hit * 2.5 - p.hurt * 2 - p.wind * 1.4; z = 17 + p.b * 1.2; fl = p.wave(0, 2) * 11
    for i, (ln, up) in enumerate(((23, 42), (15, -10))):
        for y in (-1, 1): g = math.radians(up + fl * (1 if i else -1)); U = V3(-.52, y * math.cos(g) * .72, math.sin(g) + .12); panel(s, [(0, -.6), (ln * .3, -3.6), (ln * .8, -4.8), (ln, -1), (ln * .86, 3.4), (ln * .4, 3), (0, .8)], plane((X - 1.6, y * 1.4, z + 5.6), unit(U), unit(V3(-.6, -.1 * y, -.7))), paintby('#a8f0c4', (lambda u, v: u > ln * .72, '#f0ffd8'), (lambda u, v: np.abs(v + .5) < .4, '#5cc08c'), (lambda u, v: (np.abs(u - ln * .5) < .45), '#5cc08c')), 'glow', res=.38)
    for y in (-1, 1): s.tube([(X, y * 1.3, z), (X + .4 + p.hit, y * 1.6, z - 5), (X - 2.6 - p.hit * 2, y * 1.6, z - 10)], [1.6, 1.3, .7], [SKIN, SKIN, '#3c8a50'], 'face', 8, 4)
    A = np.linspace(0, 2 * math.pi, 11)[:-1]; s.cards([(X + math.cos(t) * 1.8, math.sin(t) * 2, z + 1.6) for t in A], [(math.cos(t), math.sin(t), .4) for t in A], [(math.cos(t) * .8 - .3, math.sin(t) * .8, -1) for t in A], 7.4, 2.4, np.array([rgb(['#4c9c44', '#84cc54', '#b8e874'][i % 3]) for i in range(10)]), droop=.1)
    hd = maiden(s, p, X, z, '#6cb84c', ('#2c7a44', '#74cc68', '#d0f8a0'), '#2c9a5c', hairlen=8); s.cards([hd + (-2, y * 3, 5) for y in (-1, 1)], [(0, y, 1) for y in (-1, 1)], [(-.5, y * .6, 1) for y in (-1, 1)], 6, 2, '#a8e464'); blossom(s, hd + (2, -4.4, 3.6), 2.4, (.4, -1, .5), '#fff4fa')
    for k in range(2): A = np.linspace(0, 3.8, 10) + k * 3.1 + 2 * math.pi * p.t; s.tube([(X + math.cos(t) * 10, math.sin(t) * 8, z - 3 + k * 5 + i * .3) for i, t in enumerate(A)], [.1] + [.75] * 8 + [.1], '#e4ffe0', 'glow', 6, 3)
    s.mark('head', hd); s.mark('mouth', (X + 10, 0, z + 6))

@spirit(56, foot=5, turn=-36, tilt=10)
def gnome(s, p):
    """地の精霊。水晶の生えた帽子をかぶり、岩の拳を持つ髭の小人"""
    X = p.hit * 2.6 - p.hurt * 2.4 - p.wind * 1.6; z = 12 + p.b * .4; br, dk, rk = '#a8602c', '#6c3c28', '#9c8c74'; c = Clay(.3, 1.2); c.ball((X, 0, z), (7.4, 7.6, 7.4), br, mat='cloth'); hd = V3(X + 2 + p.hit, 0, z + 10.4 + p.b * .3)
    for y in (-1, 1):
        c.limb([(X + y * .6, y * 3.6, z - 4), (X + 1.4, y * 4, 2.4)], [3.2, 2.9], dk); c.ball((X + 3, y * 4, 1.8), (4, 3, 2), '#4a3028')
        up = p.wind * 12 * (y < 0) - p.hit * 3 * (y < 0); f = V3(X + 9 + p.hit * 6 * (y < 0) - p.wind * 5 * (y < 0), y * 9.4, z + 1 + up); c.limb([(X + 1, y * 7, z + 4), (X + 4, y * 10, z + 1 + up * .5), f], [3, 2.7, 2.6], br, group=1); c.box(f + (1.4, 0, 0), (4, 3.8, 3.8), rk, r=1.5, ry=12, mat='stone', group=2 + y, k=.4)
    c.ball(hd, (5.4, 5.4, 4.8), '#f0b890', mat='face', group=5); c.ball(hd + (5.4, 0, -1), (2, 1.9, 1.7), '#e08468', mat='face', group=5); s.clay(c); c = Clay(.3, .8); c.ring((X, 0, z - 1.6), 7.3, 1.2, '#ffc84a', mat='gold', group=1); s.clay(c)
    for y, L in ((-4.4, 9), (-2.4, 12), (0, 14), (2.4, 12), (4.4, 9)): s.tube([hd + (4 - abs(y) * .5, y, -1.8), hd + (6.4 - abs(y) * .3, y * 1.1, -L * .5 - 1), hd + (4.4 + p.wave(.2 + y * .05) * .5, y * .8, -L)], [1.9, 2.5, .3], ['#fff4dc', '#e4d4b4'], 'hair', 9, 5)
    s.lathe([(0, 15), (2, 11.6), (4, 6.6), (5.9, 2), (7.6, .4), (7, -.6), (0, -.6)], '#3c8a5c', 'cloth', c=hd + (-1.4, 0, 3.9), n=18); [s.gem(hd + V3(*q), r, h, col, d, 6) for q, r, h, col, d in (((-3.6, -3.4, 8.2), 1.7, 7, '#ffb84a', (-.7, -.5, 1)), ((-3, 2.6, 10.2), 1.5, 6.4, '#ffd88a', (-.7, .4, 1)), ((2.2, -2.8, 8), 1.2, 4.6, '#ff9a3c', (.4, -.7, 1)))]
    for y in (-1, 1): eye(s, hd + (4.6, y * 2.5, 1), 1.1, '#fff8e0', '#2a1a14', side=y, size=.6); s.tube([hd + (4.4, y * 1.2, 2.6), hd + (4, y * 4, 3)], [1, .7], '#fff4dc', 'hair', 6, 2)
    s.mark('head', hd + (0, 0, 2)); s.mark('mouth', (X + 12, 0, z + 2))

@spirit(52, foot=5, turn=-34, tilt=11, cx=-2)
def carbuncle(s, p):
    """紅玉獣。額に紅玉を持つ、若草色の幼い幻獣"""
    X = p.hit * 2 - p.hurt * 2.4 - p.wind * 1.6; z = 9.6 + p.b * .3; md, dk, lt = '#6cd0a0', '#3c9484', '#f0ffe4'; c = Clay(.3, 1.4); c.ball((X + 3, 0, z + 1), (5.4, 4.8, 5.4), md); c.ball((X * .6 - 4, 0, z - .4), (6, 5, 5.2), md); c.ball((X + 6, 0, z), (3.4, 3.4, 4.2), lt, k=.6)
    hd = V3(X + 8.6 + p.hit * 1.4, 0, z + 9 + p.b * .4 - p.wind * 2.4); c.ball(hd, (6.2, 6, 5.6), md); c.ball(hd + (5, 0, -2), (2.6, 2.9, 2), lt, k=.8); c.ball(hd + (7.4, 0, -1.2), (.8, .9, .7), '#3c2a3c', k=.2); quad(c, X, z, z, 0, p, md, lt, 6, -5, 3.6, (2.7, 2, 1.5), 2.2, 3)
    for y in (-1, 1): e = V3(-9 - p.wind * 3 + p.hit * 1.5, y * 6, 13 - p.wind * 4 + p.wave(.3) * .5); c.rod(hd + (-1.4, y * 3.6, 3), hd + e * .6, 2.2, 3, md, k=.8, flat=((.3, y * .4, 1), .5)); c.rod(hd + e * .6, hd + e, 3, .4, md, k=.8, flat=((.3, y * .4, 1), .5)); c.rod(hd + (-1, y * 4.6, 4.4), hd + e * .85 + (1, 0, 0), 1, .9, '#ffb0bc', k=.1)
    s.clay(c); w = p.wave(.1) * 1.4
    for k, (r, q) in enumerate(((5.6, dk), (5, md), (3.4, lt))): s.tube([(X * .5 - 8, 0, z + k * .3), (-14, w * .4 - k, z + 2 + k * .4), (-17, w - k * 1.4, z + 10 + k * .3), (-13, w * 1.3 - k * 1.6, z + 18 - k)], [1.8, r * .85, r, .3], q, 'fur', 12, 7)
    s.gem(hd + (4.6, 0, 3.6), 1.9, 4.4, '#ff3c50', (.75, 0, .8), 6); s.ball(hd + (6, -.8, 5), .6, '#ffffff', 'glow', 6)
    for y in (-1, 1): eye(s, hd + (4.4, y * 3.7, .2), 1.6, '#c0243c', '#30101c', side=y, size=.55); s.ball(hd + (5.6, y * 4.2, 1.1), .45, '#ffffff', 'glow', 6)
    s.tufts(np.array([(X + 7, y, z + 3) for y in (-2.6, 0, 2.6)]), np.tile((1., 0, 0), (3, 1)), (.2, 0, -1), 5, 1.6, lt, lift=.3); s.mark('head', hd + (1, 0, 2)); s.mark('mouth', hd + (5, 0, 5))

@spirit(74, foot=6, turn=-32, tilt=10, cx=1)
def fenrir(s, p):
    """魔狼。氷の結晶を背負い、切れた鎖を引きずる、蒼銀の大狼"""
    X = -p.wind * 4 + p.hit * 5 - p.hurt * 4; B = p.b * .5; low = p.wind * 5; z = 23 + B * .6; hz = 26 + B - low + p.hit * 2; md, dk, lt = '#7fa8d8', '#3c5490', '#f0f8ff'; c = Clay(.38, 2)
    c.ball((X + 8, 0, hz), (9, 7, 9), md); c.ball((X - 2, 0, z + 1.4), (9, 5.8, 6.8), md); c.ball((X * .7 - 12, 0, z), (7, 6, 7), md); hd = V3(X + 20 + p.hit * 2.4, 0, hz + 9 + B * .4 - p.wind * 4 + p.hurt * 2); jaw = .12 + p.hit * .8 + p.hurt * .4
    c.rod((X + 9, 0, hz + 3), hd - (2, 0, .4), 7.4, 5.4, md); c.ball(hd, (5.8, 5.6, 5), md); c.rod(hd + (3, 0, -.6), hd + (12.4, 0, -2 + jaw), 3.2, 1.8, lt, k=1.8); c.ball(hd + (13.4, 0, -.9 + jaw), (1.3, 1.4, 1.1), '#1c1a30', k=.3); u = jaw * .75 + .32; q = V3(9.6 * math.cos(u), 0, -9.6 * math.sin(u)); c.rod(hd + (1.6, 0, -2.6), hd + (1.6, 0, -1.6) + q, 2.3, 1.1, lt, k=.6); c.rod(hd + (4, 0, -2.6), hd + (1.6, 0, -1.2) + q, 1.1, .7, '#5c4cb0', k=.1)
    for y in (-1, 1): c.rod(hd + (-2, y * 3.2, 2.6), hd + (-5 - p.wind * 3, y * 4.6, 11.6 - p.wind * 2), 2.5, .4, md, k=1, flat=((1, 0, .3), .55))
    quad(c, X, z, hz, 0, p, md, dk, 9, -13, 5.2, (4.8, 2.8, 2), 3.6, 8); w = p.wave(.1) * 3
    for r, q_ in ((4.4, md), (3.2, lt)): s.tube([(X * .7 - 17, 0, z + 2), (-24, w * .4 - 1, z + 4), (-30, w - 2, z + 11), (-28, w * 1.5 - 2, z + 21)], [2, r, r * .95, .3], q_, 'fur', 11, 6)
    k = s.clay(c, tint=lambda v, n, q: q * (.66 + .54 * smooth3((v[:, 2:] - 4) / 30))); fur(s, k, 110, lambda v, n: (v[:, 0] < X + 16) * (v[:, 0] > X - 1) * (v[:, 2] > hz - 6), (-1, 0, -.35), 8, 2.2, np.array(rgb(lt)), lift=.35); fur(s, k, 60, lambda v, n: (v[:, 0] < X) * (v[:, 2] > 17), (-1, 0, -.4), 5.4, 1.7, lift=.2)
    for x, h, y in ((X + 4, 13, -2), (X - 2, 16, 1), (X - 8, 12, -2), (X * .8 - 14, 8, 0)): s.gem((x, y, z + 6), 2.5, h, '#8ce4ff', (-.5, y * .12, 1), 6)
    c = Clay(.3, .7); c.ring((X + 13, 0, hz + 5), 7, 1.3, '#5c6488', ry=62, mat='steel', group=1); s.clay(c)
    for i in range(3): s.ball((X + 13 - i * 1.4, -7, hz - 1 - i * 3.2 + p.wave(.1 * i) * .4), 1.5, ['#8c94b8', '#5c6488'][i % 2], 'steel', 8, (1, .5, 1.2))
    spikes(s, [hd + (x, y * (3 - x * .1), -2.4 + jaw * .8) for x in (7, 9.4, 11.4) for y in (-1, 1)], (.1, 0, -1), 2.8, .7, '#ffffff'); [eye(s, hd + (4, y * 3.8, 1.4), 1.4, '#7cf4ff', '#1c2c50', side=y) for y in (-1, 1)]; s.mark('head', hd + (2, 0, 0)); s.mark('mouth', hd + (12, 0, -2))

@spirit(80, foot=6, turn=-32, tilt=10, cx=-2)
def griffon(s, p):
    """鷲獅子。白い鷲の頭と黄金の翼を持つ獅子"""
    X = -p.wind * 4 + p.hit * 5 - p.hurt * 4; z = 22 + p.b * .5; hz = 25 + p.b * .6 - p.wind * 3 + p.hit * 3; md, dk, lt, gd = '#d89c4c', '#8c5834', '#fff4dc', '#ffc83c'; c = Clay(.4, 2); c.ball((X + 8, 0, hz), (8.6, 7.4, 8.8), lt); c.ball((X - 2, 0, z + 1), (9, 6, 6.8), md); c.ball((X * .7 - 12, 0, z), (7.4, 6.4, 7.2), md)
    hd = V3(X + 17 + p.hit * 3, 0, hz + 14 + p.b * .4 - p.wind * 3); c.rod((X + 10, 0, hz + 3), hd, 7, 5.4, lt); c.ball(hd, (6.2, 5.8, 5.8), lt); c.rod(hd + (4, 0, .4), hd + (9.6, 0, -.6), 3, 2, gd, mat='horn', group=1, k=.8); c.rod(hd + (9.4, 0, -.4), hd + (11, 0, -4.4), 1.9, .4, gd, mat='horn', group=1, k=.8); o = p.hit * 3.4 + p.hurt * 2; c.rod(hd + (3.4, 0, -2.6), hd + (8, 0, -3.4 - o), 1.7, .9, '#e09430', mat='horn', group=2, k=.4)
    for y in (-1, 1): c.rod(hd + (-2.6, y * 3.4, 3.6), hd + (-6.4, y * 5, 9.4), 2, .3, lt, k=.8)
    quad(c, X, z, hz, 0, p, md, gd, 9, -13, 5.4, (4.6, 2.8, 2), 3.8, 9); w = p.wave(.1) * 2.6; T = c.limb([(X * .7 - 18, 0, z + 2), (-24, w * .4, z + 4), (-28, w, z + 12), (-25, w * 1.3, z + 20)], [2.2, 1.7, 1.5, 1.2], md); k = s.clay(c); s.clump(T[-1], (3, 2.6, 3.6), 16, 4.4, ('#6c3c28', '#8c5834', '#b87838'))
    fur(s, k, 80, lambda v, n: (v[:, 0] > X + 2) * (v[:, 2] > hz - 6) * (v[:, 0] < X + 16), (-.6, 0, -1), 5.4, 2, np.array(rgb('#ffffff')), lift=.25); spr = p.wind * 16 - p.hit * 22 + p.wave(0) * 5
    for y, ln in ((1, .86), (-1, 1.)):
        root = V3(X + 4, y * 5, hz + 6)
        for ring, (n, L, a0, a1, q) in enumerate(((7, 40, 176, 112, ('#a8642c', '#c8843c')), (6, 27, 168, 106, ('#e8a83c', '#ffc84c')), (4, 15, 158, 96, ('#fff4dc', '#ffe8a8')))):
            for i in range(n): a = math.radians(a0 + (a1 - a0) * i / (n - 1) + spr * (.4 + .6 * i / n) * -1); U = V3(math.cos(a), y * (.30 + ring * .05), math.sin(a)); s.cards([root + U * (3 + ring) + V3(0, y * ring * .7, 0)], [(.2, -1 if y < 0 else 1, .3)], [U], L * ln * (.62 + .38 * (i + 1) / n), 4.4 - ring * .4, q[i % 2])
    [eye(s, hd + (3.6, y * 4.6, 1), 1.4, '#ff8c2c', '#2a1410', side=y) for y in (-1, 1)]; [s.tube([hd + (1.4, y * 5, 3), hd + (6, y * 3.6, 2.6)], [1, .6], '#c89c6c', 'fur', 6, 2) for y in (-1, 1)]; s.mark('head', hd + (2, 0, 0)); s.mark('mouth', hd + (10, 0, -2))

@spirit(126, foot=10, turn=-34, tilt=10, cx=3)
def behemoth(s, p):
    """巨獣。湾曲した大角と、炎のたてがみを持つ、紫紺の巨体"""
    X = -p.wind * 5 + p.hit * 7 - p.hurt * 4; B = p.b * .7; low = p.wind * 6; z = 31 + B * .6; hz = 37 + B - low + p.hit * 2; md, dk, lt = '#6c4c9c', '#3a2a64', '#b89cd4'; c = Clay(.52, 3); c.ball((X + 12, 0, hz), (15, 14.4, 15), md); c.ball((X - 5, 0, z + 2), (14, 11, 12), md); c.ball((X * .7 - 18, 0, z - 1), (11, 10, 11), md); c.ball((X + 14, 0, hz - 7), (11, 10, 9), lt, k=1.4)
    hd = V3(X + 30 + p.hit * 4, 0, hz + 7 + B * .5 - p.wind * 5 + p.hit * 2); c.rod((X + 16, 0, hz + 5), hd, 11, 9, md); c.ball(hd, (9.4, 9.4, 8.4), md); jo = math.radians(12 + p.hit * 30 + p.hurt * 14); D = V3(math.cos(jo), 0, -math.sin(jo)); c.box(hd + (9.4, 0, .4), (6.4, 6, 4), md, r=3, k=2); c.ball(hd + (15, 0, 2.4), (2, 3.4, 1.8), dk, k=.6); c.box(hd + (1, 0, -5.4) + D * 8, (8, 5.4, 2.6), lt, r=2, ry=math.degrees(jo), k=1); c.box(hd + (2, 0, -3.4) + D * 7.6, (7, 4, .8), '#c03c58', r=.6, ry=math.degrees(jo), k=.2)
    for y in (-1, 1): c.ball((X + 13, y * 12, hz + 5), (8, 6, 8.4), md); c.rod(hd + (3, y * 5.4, 5), hd + (10, y * 4.4, 4.4), 2.6, 1.6, dk, k=1)
    quad(c, X, z, hz, 0, p, md, dk, 14, -19, 11.4, (9.4, 6.6, 5), 6.6, 12); w = p.wave(.1) * 3; T = c.limb([(X * .7 - 27, 0, z), (-37, w * .3, z - 4), (-44, w, z + 4), (-43, w * 1.5, z + 16)], [6, 4.6, 3.4, 1.6], [md, dk]); k = s.clay(c, tint=lambda v, n, q: q * (.66 + .5 * smooth3((v[:, 2:] - 6) / 46))); [s.gem(T[i] + V3(0, 0, 2), 1.7, 6, '#ff9a4a', (-.4, 0, 1), 6) for i in range(6, len(T), 3)]
    F = ('#a8203c', '#f0502c', '#ffc04a')
    for i, (x, h) in enumerate(((X + 26, 15), (X + 19, 22), (X + 11, 24), (X + 2, 20), (X - 7, 15), (X * .8 - 15, 10))): flame(s, (x, 0, hz + 11 - i * 1.6 - (i > 3) * 2), h, 6, F, p.t + i * .23, -.24)
    for y in (-1, 1):
        A = lambda *q: hd + V3(q[0], y * q[1], q[2]); s.tube([A(-1, 7, 5), A(-7, 14, 9), A(-3, 20, 15), A(8, 20, 18), A(17, 15, 16)], [4.4, 4.2, 3.5, 2.4, .3], ['#5c4c50', '#c8b494', '#fff4d8'], 'horn', 11, 7); eye(s, hd + (6.6, y * 6.2, 2.6), 1.9, '#ffd84a', '#40101c', side=y); spikes(s, [hd + (11, y * 4.6, -3), hd + (14, y * 3.2, -3)], (.15, 0, -1), 6, 1.5, '#fff8e8'); spikes(s, [hd + (1, 0, -4) + D * 13 + V3(0, y * 4, 1)], (.2, 0, 1), 7, 1.6, '#fff8e8')
        for x, a in ((X + 19 + p.hit * 12 * (y < 0), 1), (X * .6 - 14, 0)): spikes(s, [(x + 1, y * 12 + t * 3.2, 2) for t in (-1, 0, 1)], (1, 0, -.4), 4.6, 1.3, '#fff0d8')
    s.mark('head', hd + (3, 0, 0)); s.mark('mouth', hd + (14, 0, -3))

@spirit(140, foot=7, turn=-34, tilt=9, cx=-3, colors=64)
def bahamut(s, p):
    """竜王。蒼黒の鱗と白銀の角、夜空の翼膜を持つ、直立した巨竜"""
    X = -p.wind * 6 + p.hit * 8 - p.hurt * 5; B = p.b * .9; md, dk, lt, sv = '#3c4c8c', '#1c2250', '#9cb0dc', '#e4ecff'; c = Clay(.6, 3); hp = V3(X * .6 - 8, 0, 30 + B * .4); ch = V3(X + 4 + p.hit * 5, 0, 54 + B); c.ball(hp, (14, 13, 14), md); c.ball(ch, (14.6, 15, 15), md); c.rod(hp, ch, 13, 13, md); c.ball(ch + (5.6, 0, -5), (10, 10, 13), lt, k=1.4); c.ball(hp + (6, 0, 2), (9, 9, 11), lt, k=1.4)
    hd = V3(X + 26 + p.hit * 10 - p.wind * 6, 0, 86 + B * 1.2 - p.hit * 10 + p.wind * 4); c.limb([ch + (2, 0, 9), ch + (9, 0, 22), hd - (4, 0, 1)], [10.4, 8, 7], md, sub=6); u = math.radians(-8 - p.hit * 6 + p.wind * 14); H = lambda x, y, h: hd + V3(x * math.cos(u) - h * math.sin(u), y, x * math.sin(u) + h * math.cos(u)); jo = math.radians(14 + p.hit * 24 + p.wind * 8); J = lambda x, y, h: H(2 + x * math.cos(jo) + h * math.sin(jo), y, -4 - x * math.sin(jo) + h * math.cos(jo)); ry = -math.degrees(u)
    c.ball(hd, (8, 7, 6.6), md, ry=ry); c.box(H(10.6, 0, .4), (8.6, 4.4, 3), md, r=2.2, ry=ry, k=1.8); c.box(J(8, 0, -.6), (8.4, 3.8, 1.6), lt, r=1.2, ry=ry + math.degrees(jo), k=1); c.box(J(8, 0, 1), (7.4, 2.8, .6), '#5c8cff', r=.4, ry=ry + math.degrees(jo), k=.2)
    for y in (-1, 1):
        c.rod(H(1, y * 5.4, 4.6), H(9, y * 4, 3.6), 2.2, 1.3, dk, k=1); st = p.hit * 6 * (y < 0); f = V3(X * .4 + st + y * 3 - 2, y * 15, 4); c.limb([hp + (2, y * 9, -2), (f[0] + 7, y * 16, 20), (f[0] - 5, y * 15, 10), f], [12, 8.4, 5, 5], [md, md, dk]); c.ball(f + (4, 0, -1), (8, 6, 3.6), dk)
        hnd = ch + V3(17 + p.hit * 9 * (y < 0) - p.wind * 7, y * 17, -9 + p.hit * 6 * (y < 0) + p.wind * 8); c.limb([ch + (2, y * 12, 4), ch + (6 - p.wind * 4, y * 19, -8), hnd], [7.4, 5.2, 3.8], [md, dk]); spikes(s, [hnd + (2, t * 2.4, 0) for t in (-1, 0, 1)], (1, 0, -.6), 6, 1.4, sv)
    w = p.wave(.1) * 3; T = np.array(c.limb([hp + (-8, 0, -4), (-31, -4, 14), (-45, -13, 7), (-51, -27, 8), (-42, -39 + w * .3, 13 + w)], [10.4, 7.6, 5.4, 3.6, 1], md, sub=5)); k = s.clay(c, tint=lambda v, n, q: np.where(((np.abs(q - np.array(rgb(lt))).sum(1) < .05) & (np.abs(v[:, 2] % 5 - 2.5) < .5))[:, None], q * .74, q * (.72 + .42 * smooth3((v[:, 2:] - 6) / 84))))
    for i in range(3, len(T) - 1, 3): s.gem(T[i] + V3(0, 0, 4 - i * .1), 1.7, 6, '#7cb4ff', (-.4, 0, 1), 6)
    [s.gem(q, 2, 8, '#7cb4ff', (-1, 0, .5), 6) for q in (ch + (-13, 0, 6), ch + (-9, 0, 14), ch + (-2, 0, 21), ch + (4, 0, 28))]
    for y, o in ((1, -7), (-1, 7)): # 翼。骨と、星をちりばめた膜
        g = math.radians(12 - p.wave(0) * 6 - p.hit * 20 + p.wind * 16); root = ch + V3(-9, y * 9, 9); U = unit(V3(-.80 if y < 0 else .10, y * .62, .06)); V_ = unit(V3(-.12, -y * .10, 1.)); R = lambda a, b: (a * math.cos(g) - b * math.sin(g), a * math.sin(g) + b * math.cos(g)); P_ = [R(*q) for q in ((0, 0), (10, 26), (26, 45), (44, 41), (58, 23), (47, 21), (45, 5), (33, 9), (27, -7), (16, 0), (8, -10))]
        star_ = lambda u, v: np.random.RandomState(int(3 + y)).rand(*u.shape) > .985; panel(s, P_, plane(root, U, V_), paintby('#4c5cc0' if y < 0 else '#34408c', (lambda u, v: v < 14, '#7c5cd0' if y < 0 else '#54409c'), (lambda u, v: v < 3, '#c088f0' if y < 0 else '#7c5cb8')), 'glow', res=.55); at = lambda q: root + U * q[0] + V_ * q[1] + V3(0, y * .8, 0)
        for tip in (3, 4, 6, 8): s.tube([at(P_[2]), at((np.array(P_[2]) + P_[tip]) * .5 + (0, 2.4)), at(P_[tip])], [1.9, 1.5, .4], [sv, lt], 'horn', 7, 4)
        s.tube([at((0, 0)), at(P_[1]), at(P_[2])], [4, 3, 2.2], [dk, md], 'skin', 9, 5); s.tube([at(P_[2]), at(P_[2]) + V3(-1, 0, 6)], [2, .2], sv, 'horn', 7, 2)
    for y in (-1, 1): A = lambda *q: H(q[0], y * q[1], q[2]); s.tube([A(-3, 5, 4), A(-11, 8, 9), A(-19, 9, 17), A(-22, 7, 27)], [2.9, 2.6, 1.8, .2], ['#8c9cc8', sv, '#ffffff'], 'horn', 9, 6); s.tube([A(-3, 6, 0), A(-10, 10, 1), A(-16, 11, 5)], [2.2, 1.6, .2], [lt, sv], 'horn', 8, 4); eye(s, H(5, y * 5.6, 2.4), 1.7, '#ffe45c', '#30101c', side=y); spikes(s, [H(x, y * 3.4, -2) for x in (12, 15.6, 18)], (.1, 0, -1), 4, 1, '#ffffff')
    s.ball(ch + V3(12, -2, 0), 4.4 + p.b * .3 + p.wind, '#5cc8ff', 'glow', 14); s.ball(ch + V3(14.6, -3, .6), 2.4, '#e8ffff', 'glow', 10); s.mark('head', hd + (3, 0, 0)); s.mark('mouth', H(18, 0, -3))

@spirit(76, foot=11, turn=-52, tilt=7, cx=-2)
def angel(s, p):
    """天使。白い翼と金の輪を持ち、聖なる杖を掲げる"""
    X = p.hit * 2 - p.hurt * 2 - p.wind; z = 23 + p.b * 1.2; spr = p.wave(0) * 6 + p.wind * 12 - p.hit * 16
    for y, ln in ((1, .84), (-1, 1.)):
        root = V3(X - 2, y * 2.4, z + 6)
        for ring, (n, L, a0, a1, q) in enumerate(((8, 29, 214, 112, ('#c8d4f4', '#e4ecff', '#f4f8ff')), (6, 20, 204, 106, ('#f4f8ff', '#ffffff', '#fff4d8')), (4, 11, 190, 100, ('#ffffff', '#fff0c4', '#ffffff')))):
            for i in range(n): a = math.radians(a0 + (a1 - a0) * i / (n - 1) - spr * (i / n)); U = V3(math.cos(a), y * .52, math.sin(a)); s.cards([root + U * (2 + ring)], [(.2, -1 if y < 0 else 1, .3)], [U], L * ln * (.72 + .3 * math.sin(math.pi * (i + 1.6) / (n + 1))), 3 - ring * .2, q[i % 3])
    f = p.wave(.2) * .8; s.lathe([(2.4, 3), (3.4, -2), (5.2, -10), (6.6, -16), (5.4, -17.4), (0, -17.4)], '#fffaf0', 'cloth', c=(X, 0, z), n=18); A = np.linspace(0, 2 * math.pi, 17); s.tube([(X + math.cos(t) * 6.5, math.sin(t) * 6.5, z - 16) for t in A], .9, GOLD, 'gold', 6, 1); s.tube([(X + 2.6, -1, z + 1), (X + 5, -1.4 + f, z - 8), (X + 6.4 + f, -1.6, z - 14)], [1.5, 1.7, 1.4], ['#6ca4f0', '#a8d0ff'], 'cloth', 8, 5)
    hd = maiden(s, p, X, z, '#fffaf0', ('#c88c30', '#ffd460', '#fff4b0'), '#3c84d8', hairlen=12, arm=((3, 5, 4), (6.4, 5.4, 7.4)), sleeve='#fffaf0'); c = Clay(.26, .7); c.ring((X + .3, 0, z + 1), 2.8, .8, GOLD, mat='gold', group=1); s.clay(c)
    s.tube([hd + (-1.4 + math.cos(t) * 4.6, math.sin(t) * 4.6, 8.4 + p.b * .4) for t in A], .85, '#fff0a0', 'glow', 7, 1); q = V3(X + 7.4 + p.hit * 3 - p.wind * 3, 5.8, z + 7.4 + p.hit * 3.4 - p.wind * 1.5); s.tube([q + (-1, 0, -15), q + (1, 0, 16)], .75, GOLD, 'gold', 7, 2); s.gem(q + (1.2, 0, 17), 1.9, 6.4, '#a8f0ff', (.05, 0, 1), 6); [s.cards([q + (1, 0, 15)], [(.6, -.8, 0)], [(d * .6, d * .5, .55)], 5.4, 1.7, '#ffe49a') for d in (-1, 1)]
    s.mark('head', hd); s.mark('mouth', q + (1, 0, 20))

@spirit(56, foot=10, turn=-34, tilt=9)
def imp(s, p):
    """冥魔。蝙蝠の翼と槍の尾を持つ、不敵に笑う小さな悪魔"""
    X = p.hit * 3 - p.hurt * 2.4 - p.wind * 2; z = 14 + p.b * 1.2; md, dk, lt = '#8c3cb0', '#4c1c70', '#e08cf4'; c = Clay(.28, 1.2); c.ball((X, 0, z), (4.4, 4.4, 5), md); c.ball((X + 1.6, 0, z - .6), (3.2, 3.2, 3.8), lt, k=.5); hd = V3(X + 2 + p.hit * 1.4, 0, z + 10 + p.b * .4 - p.wind); c.ball(hd, (6.4, 6.4, 5.8), md)
    for y in (-1, 1):
        c.rod(hd + (-1, y * 5, .6), hd + (-4, y * 12, 3 + p.wave(.2) * .5), 2.4, .3, md, k=.8, flat=((1, 0, 0), .5)); c.limb([(X, y * 2.6, z - 3.6), (X + 2.4, y * 3.4, z - 7), (X + .4, y * 3.4, z - 10)], [2, 1.6, 1.3], [md, dk]); c.ball((X + 1.4, y * 3.4, z - 10.6), (2.2, 1.6, 1.2), dk)
        h = V3(X + 7 + p.hit * 4 - p.wind * 4, y * 5.4, z + 2 + p.wind * 5 + p.hit); c.limb([(X + .6, y * 4, z + 2.4), (X + 3, y * 6.6, z + 1), h], [1.6, 1.4, 1.5], md, group=2 + y); spikes(s, [h + (.8, t, 0) for t in (-1, 0, 1)], (1, 0, -.3), 2.6, .7, '#fff0d8')
    s.clay(c); w = p.wave(.1) * 1.4; Q = s.tube([(X - 3.4, 0, z - 3), (X - 9, w * .4, z - 6), (X - 14, w, z - 1), (X - 13, w * 1.3, z + 6)], [1.3, 1.1, .9, .7], [md, dk], 'skin', 8, 6); s.cards([Q[-1]] * 2, [(0, -1, 0)] * 2, [(.5, 0, 1), (-.7, 0, .8)], 5, 2.2, lt)
    for y in (-1, 1):
        g = math.radians(30 + p.wave(0, 2) * 13 + p.wind * 12 - p.hit * 12); U = V3(-.62, y * math.cos(g) * .7, math.sin(g)); panel(s, [(0, 1), (7, 5.4), (15, 6), (21, 1), (16.4, .6), (15, -4), (10.4, -1.6), (7.6, -6.4), (3.4, -2.4)], plane((X - 3, y * 2.4, z + 4), unit(U), unit(V3(-.25, 0, 1))), paintby('#c8408c' if y < 0 else '#7c2c78', (lambda u, v: v > 3.4, dk), (lambda u, v: np.abs(v - (u - 8) * .5) < .5, dk)), 'glow', res=.38)
        s.tube([hd + (.6, y * 3.6, 4.4), hd + (-.4, y * 6, 8.4), hd + (3.6, y * 6.4, 11.4)], [1.7, 1.3, .2], ['#5c3c50', '#ffe0b0'], 'horn', 8, 5); eye(s, hd + (5, y * 2.8, 1), 1.7, '#fff04a', '#300c20', side=y, size=.5, flat=(.7, .9, 1.1))
    s.tube([hd + (5.4, y, -2.4 + abs(y) * .34) for y in (-3.6, -1.8, 0, 1.8, 3.6)], [.3, .95 + p.hit * .5, 1.1 + p.hit * .7, .95 + p.hit * .5, .3], '#3c0c2c', 'dark', 7, 3); spikes(s, [hd + (6.2, y, -1.6) for y in (-1.6, 1.6)], (.1, 0, -1), 1.8, .55, '#ffffff'); s.mark('head', hd + (1, 0, 1)); s.mark('mouth', (X + 11, 0, z + 3))
