# 地下16〜20階　月影の祭殿の敵（続き）
import math
import numpy as np
from kit3 import *
from clay import Clay, curve
from foe import foe
from parts import *
from parts_b import *
SILVER, DARK, GOLD, MOON, PALE = '#a8b4d0', '#4a5480', '#dcaa48', '#8ae4ff', '#ffe48a'

@foe(66, foot=5, turn=-62, tilt=8)
def mirror(s, p):
    """月鏡。銀の縁飾りと三日月を持つ、宙に浮く魔法の鏡"""
    X = -p.wind * 3 + p.hit * 4 - p.hurt * 3; z = 27 + p.b * 1.6; a = -p.wind * 14 + p.hit * 10 - p.hurt * 8; M = lambda *q: c_at(X, z, a, q); n = unit(M(1, 0, 0) - M(0, 0, 0)); up = unit(M(0, 0, 1) - M(0, 0, 0)); A = np.linspace(0, 2 * math.pi, 33); g = p.wind + p.hit
    s.lathe([(0, -1.6, DARK), (12.4, -1.6, DARK), (13.4, 0, '#7c88b4'), (0, .2)], DARK, 'shell', M(-1, 0, 0), n, 40)
    def glass(u, v): r = np.hypot(u, v); c = paintby('#4a74c8', (lambda u, v: r < 8.8, '#5c94e0'), (lambda u, v: np.hypot(u + 1.6, v - 1.4) < 5.6, '#8cc4f8'), (lambda u, v: (np.abs(u + v * .8 + 3.4) < 1.1) | (np.abs(u + v * .8 + 6.2) < .5), '#e8f8ff'))(u, v); return c
    panel(s, [(math.cos(q) * 11.4, math.sin(q) * 11.4) for q in A[:-1]], plane(M(.4, 0, 0), (0, 1, 0), up), glass, 'glow', res=.4, sub=1)
    s.tube([M(.8, 12.4 * math.cos(q), 12.4 * math.sin(q)) for q in A], [1.9] * 33, GOLD, 'gold', 9, 1)
    for i in range(12): q = math.pi * i / 6 + .26; s.ball(M(1.6, 12.6 * math.cos(q), 12.6 * math.sin(q)), 1.15, MOON if i % 3 == 0 else '#fff0b0', 'gem', 8)
    for i in range(8): # 縁飾り
        q = math.pi * (i + .5) / 4; d = (0, math.cos(q), math.sin(q)); 
        if abs(q - math.pi / 2) > .3: b = M(0, 13.4 * d[1], 13.4 * d[2]); s.tube([b, M(0, 17 * d[1] + 1.4 * d[2], 17 * d[2] - 1.4 * d[1]), M(.4, 19.6 * d[1] - 1.2 * d[2], 19.6 * d[2] + 1.2 * d[1])], [2.4, 1.7, .2], SILVER, 'steel', 8, 4)
    moon(s, M(.6, 0, 21), -up, (0, 1, 0), 6.4, .45, .85, PALE, '#fff8d8'); s.ball(M(1, 0, 20.6), 2, MOON, 'gem', 12)
    eye_ = 1 - p.hurt * .5; panel(s, [(-6, 0), (-3, 2.6 * eye_), (0, 3.4 * eye_), (3, 2.6 * eye_), (6, 0), (3, -2.4 * eye_), (0, -3.2 * eye_), (-3, -2.4 * eye_)], plane(M(1.2, 0, -.6), (0, 1, 0), up), paintby('#ffffff', (lambda u, v: np.hypot(u, v) < 2.9, '#2c3c94'), (lambda u, v: np.hypot(u, v) < 1.5 + g, '#ffe48a' if not g else '#ffffff')), 'glow', res=.34)
    for y in (-1, 1): # 青い飾り紐
        for j, (o, L) in enumerate(((10, 15), (7.4, 19))): w = p.wave(j * .25 + (y > 0) * .4) * 1.6; s.tube([M(-.6, y * o, -12), M(-1.6 - w * .3, y * (o + 1.6), -13.4 - L * .3) , M(-2.4 + w, y * (o + .4), -12 - L * .66), M(-2 + w * 1.6, y * (o + 2.4), -10 - L)], [1.7, 1.6, 1.4, .3], ['#5a48b0', '#7c6cd8', '#5a48b0', '#b0a0f4'], 'cloth', 7, 5)
    for i in range(5): q = 2 * math.pi * (i / 5 + p.t / 5) ; r = 21 + 1.6 * math.sin(i * 2.) + p.wind * 2; s.gem(M(3.4 * math.cos(q * 1.), r * math.cos(q), r * .92 * math.sin(q)), 1.4, 5, '#b8ecff', (0, math.cos(q), math.sin(q)))
    if p.hit: s.ball(M(6, 0, -.6), 3.6, '#ffffff', 'glow', 14); [s.tube([M(6, 0, -.6), M(12, 9 * math.cos(q), -.6 + 9 * math.sin(q))], [1, .1], '#c8f4ff', 'glow', 5, 2) for q in np.linspace(.3, 6.6, 9)[:-1]]
    s.mark('head', M(2, 0, 0))

@foe(76, foot=6, turn=-40, tilt=9)
def gargoyle(s, p):
    """石翼の魔像。石の翼と角を持つ、屈んだ姿の魔像"""
    B = p.b * .6; X = -3 - p.wind * 3 + p.hit * 6 - p.hurt * 4; lz = p.hit * 4; z = 18 + B + lz - p.wind * 3; ln = 16 + p.hit * 18 - p.wind * 4 - p.hurt * 8; st, dk, lt = '#8c96b0', '#545e80', '#bcc6d6'; M = lambda *q: c_at(X, z, ln, q); W = dict(mat='stone'); c = Clay(.38, 1)
    for y in (-1, 1): # 脚
        k = V3(X + 7 + p.hit * 2, y * 9.4, 13 + lz); ft = V3(X + 1 - p.hit * 5, y * 9.6, 2 + lz * 1.6); c.limb([(X - 3, y * 5, z - 2), k], [5.4, 3.8], st, **W); c.limb([k, ft + (-3, 0, 3), ft], [3.4, 2.6, 2.4], dk, **W); [c.rod(ft, ft + (6, t * 2.6, -1.2), 1.7, .8, lt, k=.5, **W) for t in (-1, 0, 1)]
    c.push((X, 0, z), ry=ln); c.ball((-1, 0, 0), (7, 7, 6.4), dk, **W); c.ball((1.4, 0, 9), (7.4, 8.4, 8.4), st, k=1.6, **W); c.box((6, 0, 10), (2.8, 5.8, 4), lt, r=1.6, k=.8, **W); [c.box((6.4, 0, 3.4 - i * 3), (1.8, 4, 1.1), lt, r=.7, k=.4, **W) for i in range(2)]; c.pop()
    hd = M(8, 0, 21); c.rod(M(3, 0, 14), hd, 4.8, 4, st, **W); c.ball(hd, (6, 5.8, 5.4), st, group=2, **W); c.box(hd + (4.4, 0, -2.4 - p.hit * .8), (4, 3.8, 2.2), lt, r=1.4, group=2, k=1, **W); c.box(hd + (4.4, 0, 2.4), (2.4, 5.4, 1.4), dk, r=.7, ry=10, group=2, k=.5, **W); c.box(hd + (6.4, 0, -3.6 - p.hit), (3, 2.8, .7 + p.hit * 1.4), '#20263c', r=.3, cut=True, group=2, k=.2)
    for y in (-1, 1):
        c.limb([hd + (-1, y * 4, 3.6), hd + (-3, y * 8, 8), hd + (-1, y * 9.6, 13.4), hd + (3, y * 8.4, 17)], [2.4, 2, 1.4, .3], dk, group=3, **W); c.rod(hd + (-2, y * 5, 0), hd + (-6, y * 10.4, 2.4), 1.7, .3, st, group=2, k=.5, **W)
        r = p.wind * 14 - p.hit * 2; e = p.hit * 8; el = M(3 + e * .5, y * 14.4, 6 + r * .6); hn = M(13 + e, y * 12.4, 1 + r + p.hit * 5); c.limb([M(2, y * 8.4, 13), el, hn], [4.6, 3.6, 3.2], [st, dk], group=4, **W); c.ball(hn, (3.4, 3, 3), st, group=4, k=.6, **W); d = unit(hn - el) * .7 + V3(.3, 0, -.4 + p.wind * .7); [c.rod(hn + (0, t * 2, 0), hn + unit(d) * 7 + (0, t * 2.6, 0), 1.35, .3, lt, group=4, k=.4, **W) for t in (-1, 0, 1)]
    def rock(v, n, q): r = np.where((noise3(v * .22, 3) > .60)[:, None], q * .86, q); return np.where((np.abs(noise3(v * .15, 9) - .5) < .014)[:, None], np.array(rgb('#3c4466')), r)
    k = s.clay(c, tint=rock); f = p.wave(.1) * 4 + p.wind * 24 - p.hit * 12
    for y in (-1, 1): batwing(s, M(-5, y * 5, 12), y, 34 + f, 24 - p.hit * 10, 1.16, '#7480a4', '#a8b2c8', '#4c5680', r=1.4); s.ball(hd + (5, y * 2.8, .5), 1.3 + p.wind * .3, '#ffd84a', 'eye', 10); rune(s, [M(7.4, y * 3, 13.6), M(8, y * 4.8, 11), M(7.8, y * 3, 8.4)], .5)
    s.ball(M(8.4, 0, 11), 1.7, MOON, 'gem', 10); spikes(s, [hd + (7.4, y * 2.4, -4.6 - p.hit * 1.4) for y in (-1, 1)], (.1, 0, 1), 3.6, .9, '#e8ecf4', 'stone')
    w = p.wave(.3) * 1.6; T = s.tube([M(-6, 0, -1), V3(X - 15, 0, z - 6), V3(X - 21, w * .4, z - 3), V3(X - 23, w, z + 5)], [2.8, 2.2, 1.7, 1], st, 'stone', 8, 5); s.slab([T[-1] + V3(-3, 0, 0), T[-1] + V3(-.4, 0, 7), T[-1] + V3(3, 0, 0), T[-1] + V3(0, 0, -2)], 1, lt, 'stone')
    moss(s, k, 50, lambda v, n: (n[:, 2] > .6) * (fbm3(v * .2, 3) > .46), ('#2c4a5c', '#3f7a74', '#74b490'), 2.4, 1.1); s.mark('head', hd); s.mark('mouth', hd + (8, 0, -3))
def rune(s, pts, r=.42, col=MOON): s.tube(pts, [r] * len(pts), col, 'glow', 6, 1)

@foe(72, foot=8, turn=-32, tilt=9, cx=-1)
def panther(s, p):
    """宵闇の黒豹。星の模様の毛並みと、額に三日月を持つ黒豹"""
    B = p.b * .4; X = -2 - p.wind * 4 + p.hit * 5 - p.hurt * 3; lp = p.hit * 7; low = p.wind * 5; hz = 18 + B - low + lp * 1.3; pz = 18.6 + B * .6 - p.wind * .4 + lp * .5; md, dk, lt = '#3c3f70', '#24244c', '#6470b0'; c = Clay(.36, 1.8)
    c.ball((X + 6, 0, hz), (7, 5.6, 6.6), md); c.ball((X - 3, 0, (hz + pz) / 2 - .4), (9, 4.8, 5.2), md); c.ball((X - 12, 0, pz), (6.4, 5.2, 6.2), md); hd = V3(X + 16.4 + p.hit * 2, 0, hz + 4.6 + B * .4 - p.wind * 1 + p.hurt * 1.4); c.rod((X + 7, 0, hz + 2), hd - (2, 0, .6), 5, 4.2, md)
    c.ball(hd, (5.8, 6, 5.4), md); j = math.radians(8 + p.hit * 32 + p.hurt * 14); c.ball(hd + (3.8, 0, -1.2 + p.hit * .5), (3.6, 3.2, 2.5), lt, k=.9); c.ball(hd + (7, 0, -.2 + p.hit * .5), (1, 1.4, .9), '#1c1a30', k=.3); c.rod(hd + (1, 0, -2.8), hd + (1 + 5.4 * math.cos(j), 0, -2.8 - 5.4 * math.sin(j)), 2.3, 1.5, lt, k=.4); c.rod(hd + (2, 0, -2.2), hd + (1 + 5 * math.cos(j), 0, -1.6 - 5 * math.sin(j)), 1.4, 1, '#c04468', k=.1)
    for y in (-1, 1):
        c.rod(hd + (-1, y * 3.8, 3), hd + (-2 - p.wind * 1.6, y * 5.8, 8.6 - p.wind * 2), 2.5, 1, md, k=.5, flat=((1, 0, .2), .6))
        st = p.hit * 11 * (1 if y < 0 else .8); up = p.hit * 9 * (1 if y < 0 else .7); f = X + 6 + y * 2.4; c.limb([(f, y * 4, hz - 2), (f - 1.4 + st * .5, y * 4.8, (hz + 2) * .5 + up * .7), (f + 1 + st, y * 4.8, 2.8 + up)], [4.4, 2.8, 2], [md, dk]); c.ball((f + 2.4 + st, y * 4.8, 1.8 + up), (3.4, 2.5, 1.8), dk)
        r = X * .6 - 12 - y * 2.4 - p.hit * 3; c.limb([(X - 12, y * 3.8, pz - .5), (r + 4, y * 5, pz - 8), (r - 3, y * 5, 6.6), (r - .6, y * 5, 2.4)], [5.4, 3.3, 1.8, 1.8], [md, dk]); c.ball((r + 1, y * 5, 1.6), (3.3, 2.4, 1.6), dk)
    w = p.wave(.1) * 2.6; c.limb([(X - 17, 0, pz + 2), (X - 24, w * .3, pz - 1), (X - 30, w * .7, pz + 3), (X - 32, w, pz + 11), (X - 28.6, w * 1.4, pz + 16)], [2.4, 2, 1.9, 1.9, 1.5], md)
    def coat(v, n, q): d = shade(v, 5, 27, (dk, md, md, '#4c5490'), .12); g = v * .34; a = noise3(g, 4); d = np.where(((a > .64) & (np.abs(n[:, 1]) > .2))[:, None], np.array(rgb('#2a2a58')), d); return np.where(same(q, md), d, q)
    k = s.clay(c, tint=coat); fur(s, k, 16, lambda v, n: (np.abs(v[:, 0] - hd[0] + 1) < 2) * (v[:, 2] < hd[2] + 1) * (np.abs(n[:, 1]) > .4), (-1, 0, -.5), 3.4, 1.3, lt, lift=.3)
    R = np.random.RandomState(3) # 星の模様
    for x, h, r in ((-14, 3, .9), (-10, 1, .6), (-7, 3.4, 1), (-2.6, 1.4, .7), (-1, -2, .6), (9, -3, .7), (-16, -1, .6)): yy = -5.4 if abs(x) > 5 else -4.8; s.ball((X + x, yy, (hz if x > 0 else pz) + h), r, MOON if r < .9 else '#e8f8ff', 'glow', 7)
    for y in (-1, 1): eye(s, hd + (4.4, y * 3.8, 1.4), 1.6, '#ffe46a', '#1a1430', side=y * .8, size=.42)
    s.ball(hd + (4.6, 0, 3.6), 1.1, MOON, 'glow', 8, (.8, .8, 1.3)); spikes(s, [hd + (6, y * 1.8, -1.8) for y in (-1, 1)], (.05, 0, -1), 2.8, .65, '#fff8e8'); e = V3(X - 28.6, w * 1.4, pz + 16); [flame(s, e, 7, 1.9, ('#4a4ad8', '#7ab4ff', '#d8f4ff'), p.t * 2, -.2)]
    s.mark('head', hd); s.mark('mouth', hd + (7, 0, -2))

@foe(74, foot=2, turn=-50, tilt=7)
def priest(s, p):
    """影の神官。三日月の杖を掲げる、顔の見えない影の神官"""
    X = -2 - p.wind * 2 + p.hit * 3 - p.hurt * 4; z = 9 + p.b * 1.5; ln = p.hit * 9 - p.wind * 5 - p.hurt * 6; M = lambda *q: c_at(X, z, ln, q); rb, rd, li, gd = '#5a4a9c', '#362c68', '#c8d0ec', GOLD; w = p.wave(.1)
    hem = lambda A: 2.2 * np.sin(A * 7 + 1) + 1.6 * np.sin(A * 4 + p.t * 2 * math.pi); gown(s, [(12, -4), (11.4, 2), (9, 10), (6.6, 18), (6, 26)], 8, rb, c=(X, 0, z), lean=(math.sin(math.radians(ln)) * 26, 0), hem=hem, amp=.13, ph=w * .5, tint=striped(li, .30, gd, gd, rd, 8)); gown(s, [(11, -3), (6, 18)], 8, '#1a1434', c=(X, 0, z), hem=hem, amp=.1)
    c = Clay(.38, 1.2); c.ball(M(0, 0, 25), (6.4, 9, 5.4), rb, mat='cloth'); H = turned(M(2.4, 0, 35 + p.b * .3), -8, 1, 4 + p.hit * 8 - p.wind * 8); cowl(c, H, 7.8, rb, g=1, peak=(-6, 0, 6))
    r0 = M(9 + p.hit * 6, -11, 19 + p.wind * 5); l0 = M(10 + p.hit * 9 - p.wind * 2, 9.4, 23 + p.wind * 7 + w * .6); s.clay(c)
    for y, h in ((-1, r0), (1, l0)): # 広い袖と手
        o = M(0, y * 8, 27); d = unit(h - o); L = np.linalg.norm(h - o); s.lathe([(0, 0), (3.4, 0, rb), (3.8, L * .45, rb), (5.6, L * .86, rd), (6, L * .9, gd), (5.6, L * .96, gd), (4, L * .84, '#1a1434'), (0, L * .7, '#1a1434')], rb, 'cloth', o, d, 14); s.ball(h, 2.1, '#9c94c8', 'skin', 10); [s.tube([h, h + unit(d + V3(0, t * .3, .1)) * 3.4], [.8, .4], '#9c94c8', 'skin', 5, 2) for t in (-1, 0, 1)]
    s.lathe([(0, 1), (10.4, -2.4, gd), (10.8, -1.4, gd), (7, 2.6, rd), (4.4, 5, gd), (4, 5.4, gd)], rd, 'cloth', M(-.4, 0, 24), unit(M(0, 0, 1) - M(0, 0, 0)), 18); s.gem(M(8, 0, 24.6), 2, 4.4, MOON, (1, 0, .2))
    for y in (-1, 1): s.ball(H(4.6, y * 2.4, -.4), 1.15 + p.wind * .4, '#ff6ad8', 'eye', 10); s.ball(H(5.4, y * 2.4, -.2), .5, '#fff0ff', 'eye', 7)
    moon(s, H(6.6, 0, 7.2), H(0, 0, -1) - H(0, 0, 0), H(0, 1, 0) - H(0, 0, 0), 3.2, .45, .85, PALE, '#fff8d8')
    d = unit(V3(.16 + p.hit * .5 - p.wind * .2, .02, 1)); a, b = r0 - d * 22, r0 + d * 22; s.tube([a, b], [1, 1], '#7c6a9c', 'wood', 8, 2); s.ball(b, 1.9, gd, 'gold', 10); u = unit(np.cross((0, 1, 0), d)); moon(s, b + d * 6.4, -d, V3(0, 1, 0) * .8 + u * .6, 6.8, .42, .84, PALE, '#fff8d8', 'gold', 1.2); s.ball(b + d * 7.6, 2.4, MOON, 'glow', 12)
    o = l0 + V3(4 + p.hit * 5, 0, 5 + w * .6); r = 3.6 + p.wind * 2.4 + p.hit * .8; s.ball(o, r, '#2c1a5c', 'gem', 16); [s.tube([o + r * 1.4 * V3(math.cos(q) * .9, math.sin(q) * .9, .5 * math.sin(q + i)) for q in np.linspace(p.t * 6.28 + i * 2, p.t * 6.28 + i * 2 + 2.4, 7)], [.2, .5, .7, .7, .6, .4, .1], '#c86aff', 'glow', 5, 2) for i in range(3)]
    s.mark('head', H(3, 0, 0))

@foe(86, foot=7, turn=-38, tilt=9, cx=1)
def armor(s, p):
    """彷徨う古鎧。中に青い鬼火を宿し、大剣を担ぐ古い鎧"""
    B = p.b * .6; X = -3 - p.wind * 4 + p.hit * 5 - p.hurt * 4; z = 23 + B - p.wind * 1.4 - p.hit * 1.6; ln = p.hit * 14 - p.wind * 9 - p.hurt * 6; M = lambda *q: c_at(X, z, ln, q); st, dk, lt, rs, gd = '#8490ac', '#465074', '#c4cede', '#8c6a5c', '#c89a4a'; W = dict(mat='steel'); c = Clay(.38, .5); G = '#5ad8ff'
    for y in (-1, 1):
        fx = X + (6 + p.hit * 5 if y < 0 else -6 - p.hit * 3); kn = V3(X * .4 + fx * .6 + 2.4, y * 6.6, 14); s.tube([(X, y * 4.6, z - 2), kn], [2.2, 2], G, 'glow', 8, 2); s.tube([kn, (fx, y * 6.8, 5)], [2, 1.8], G, 'glow', 8, 2); c.rod((X + .6, y * 5, z - 3), kn + (-.6, 0, 2.4), 4, 3.4, dk, group=1 + (y > 0), **W); c.ball(kn, (3.4, 3.4, 3.4), gd, mat='gold', group=3 + (y > 0)); c.rod(kn + (-.6, 0, -3), (fx, y * 6.8, 4.4), 3.2, 3.9, st, group=5 + (y > 0), **W); c.box((fx + 2, y * 6.8, 1.9), (5.4, 3.2, 1.9), dk, r=1.4, group=7 + (y > 0), **W)
    c.push((X, 0, z), ry=ln); c.rod((0, 0, -2), (0, 0, 5), 7, 5.4, dk, group=9, **W); c.ball((1, 0, 11), (7.8, 9.6, 8.4), st, group=10, **W); c.box((7.4, 0, 11), (2, .9, 7), lt, r=.6, group=10, k=.8, **W); c.box((0, 0, 20), (12, 14, 3.4), st, r=1, cut=True, group=10, k=.4); c.ring((0, 0, 2.4), 6.4, 1.2, gd, mat='gold', group=11); c.ring((0, 0, 16.6), 6, 1.3, gd, mat='gold', group=11)
    for y in (-1, 1): [c.ball((-1, y * (11 + i * 1.6), 16 - i * 3), (6.4 - i * .8, 4.4, 4.4 - i * .4), lt if i % 2 == 0 else dk, group=12 + i + 3 * (y > 0), **W) for i in range(3)]; spikes_at = None
    c.pop(); s.clay(c, tint=lambda v, n, q: np.where((fbm3(v * .22, 6) > .60)[:, None] & same(q, st) | (fbm3(v * .22, 6) > .62)[:, None] & same(q, dk), np.array(rgb(rs)) * .5 + q * .5, q))
    s.ball(M(0, 0, 18.4), 4.6, G, 'glow', 12, (1, 1, .8)); hd = M(2, 0, 27.6 + B * .8 + p.hurt * 2); h = Clay(.36, .5); h.push(hd, ry=ln * .6); h.ball((0, 0, .6), (6.4, 6, 7), st, **W); h.box((0, 0, -8), (8, 8, 3), st, r=.3, cut=True, k=.2); h.rod((6.4, 0, 6), (6, 0, -5.4), 1, .9, lt, k=.3, **W); h.box((6, 0, .4), (3, 5.2, 1.1), '#10142c', r=.3, cut=True, k=.2); [h.rod((5.4, y * 1.9, -2.4), (5, y * 1.9, -6), .5, .5, '#10142c', cut=True) for y in (-1, 1)]; h.ring((0, 0, 3), 6.4, .9, gd, mat='gold', group=1); h.pop(); s.clay(h)
    for y in (-1, 1): s.ball(hd + (4.4, y * 2.5, .5), 1.2, G, 'eye', 10); s.tube([hd + (0, y * 5.4, 3.4), hd + (-1, y * 10, 6), hd + (1, y * 12, 11.4)], [1.7, 1.4, .2], '#e4dcc4', 'horn', 8, 4)
    for i in range(3): flame(s, hd + (-3.4 - i * 1.6, 0, 6.4 - i * 1.4), 10 - i * 1.4, 2.2, ('#2c5ad8', '#4ac8ff', '#e0fcff'), p.t * 2 + i * .3, -.5) # 兜から立ち上る鬼火
    # 大剣。両手で握る
    a = math.radians(52 + p.wind * 82 - p.hit * 60 - p.hurt * 10 + p.b * 1.4); d = V3(math.cos(a), -.10, math.sin(a)); h0 = M(10 - p.wind * 8 + p.hit * 5, -7 + p.hit * 2, 9 + p.wind * 14 + p.hit * 0); h1 = h0 - unit(d) * 6; b = Clay(.38, .5)
    for y, hh in ((-1, h0), (1, h1)): sh = M(-1, y * 12, 13); el = sh * .5 + hh * .5 + V3(-1, y * 4.4, -3); s.tube([sh, el, hh], [1.9, 1.8, 1.6], G, 'glow', 8, 2); b.rod(sh + (el - sh) * .3, el - (el - sh) * .12, 3.1, 2.7, dk, group=1, **W); b.ball(el, 2.7, gd, mat='gold', group=2); b.rod(el + (hh - el) * .16, hh, 2.6, 3.1, st, group=3 + (y > 0), **W); b.ball(hh, 3, dk, group=5, **W)
    s.clay(b); u = unit(np.cross(d, (0, 1, 0))); d = unit(d); g = h0 + d * 4; s.tube([h1 - d * 4, g], [1.1, 1.1], '#5a3a48', 'wood', 8, 2); s.ball(h1 - d * 5, 2, gd, 'gold', 10); s.tube([g - u * 6.6, g, g + u * 6.6], [1.2, 1.9, 1.2], gd, 'gold', 8, 3)
    L = 36; pts = [(0, 3.3), (L * .5, 3.1), (L * .84, 3.9), (L, 0), (L * .84, -3.9), (L * .5, -3.1), (0, -3.3)]; n = np.cross(d, u)
    for q in (-1, 1): panel(s, pts, plane(g + n * q * .7, d, u), paintby('#9caac8', (lambda x, y: np.abs(y) < .8, '#5c688c'), (lambda x, y: y > 2.1, '#e8f0fc'), (lambda x, y: (np.abs(y - 3.4) < 1) & (np.abs(x - 13) < 1.2), '#5c688c')), 'steel', res=.4, sub=1)
    w = p.wave(.2) * 1.6; panel(s, [(-7, 0), (7, 0), (8, -10), (9, -19), (5.4, -16), (2.6, -21), (-1, -16.4), (-4.4, -20), (-8.4, -15), (-8, -8)], plane(M(-6, 0, 15), (0, 1, 0), (.30 + w * .04, 0, 1)), paintby('#4a3a7c', (lambda x, y: (np.abs((x + 20) % 5 - 2.5) < .5), '#322860')), 'cloth', res=.42, sub=2) # 破れた外套
    s.mark('head', hd); s.mark('mouth', hd + (6, 0, -4))

@foe(120, foot=7, turn=-42, tilt=9, cx=6)
def reaper(s, p):
    """宵闇の刈手。三日月の大鎌を構え、裂けた外套をまとう骸骨の刈手"""
    X = -5 - p.wind * 4 + p.hit * 7 - p.hurt * 5; z = 12 + p.b * 2.2; ln = 10 + p.hit * 14 - p.wind * 12 - p.hurt * 8; M = lambda *q: c_at(X, z, ln, q); rb, rd, lt, bn, gd = '#4c3f84', '#2a2250', '#7866c0', '#e8e4d8', GOLD; w = p.wave(.1); sn = math.sin(math.radians(ln))
    hem = lambda A: 5 * np.sin(A * 5 + 1) + 3.4 * np.sin(A * 9 + p.t * 2 * math.pi) - 2; ph = p.t * 2 * math.pi
    gown(s, [(17, -4), (17.4, 6), (14, 20), (10.4, 32), (9.6, 42)], 9, rb, c=(X - 5, 0, z), lean=(sn * 42 + 4, 0), hem=hem, amp=.17, ph=w * .6, tint=striped(rd, .4, None, None, rd, 9)); gown(s, [(14.4, 0), (9, 30)], 9, '#17112e', c=(X - 5, 0, z), lean=(sn * 30 + 3, 0), hem=hem, amp=.12)
    c = Clay(.5, 1.8); c.ball(M(0, 0, 40), (10.4, 15, 8), rb, mat='cloth'); H = turned(M(5, 0, 56 + p.b * .6), -10, 1.5, 8 + p.hit * 10 - p.wind * 12); cowl(c, H, 8, rb, g=1, peak=(-7, 0, 5), opening=(.62, .72, .84)); s.clay(c)
    q = Clay(.4, .8); q.ball(H(2, 0, .8), np.array((4.6, 4.7, 4.9)) * 1.5, bn, mat='bone'); q.box(H(3.4, 0, -3.9 - p.hit * .8), np.array((2.6, 2.7, 1.5)) * 1.5, bn, r=1.6, mat='bone', k=1); [q.ball(H(6, y * 2.1, .4), np.array((2, 1.5, 1.7)) * 1.5, '#1a1030', cut=True, k=.2) for y in (-1, 1)]; q.ball(H(6.6, 0, -1.9), (1.4, .9, 1.4), '#1a1030', cut=True, k=.2); [q.rod(H(6.6, y * .95, -3), H(6.4, y * .95, -4.8), .32, .32, '#3a2c50', cut=True) for y in (-1.6, -.5, .5, 1.6)]; s.clay(q)
    for y in (-1, 1): s.ball(H(5, y * 2.1, .4), 1.25 + p.wind * .6, '#8ae4ff' , 'eye', 10); s.ball(H(6, y * 2.1, .5), .6, '#ffffff', 'eye', 7)
    for i, (r, h, q) in enumerate(((17, 32, rb), (13, 37, lt))): gown(s, [(r, h - 3), (r * .84, h + 6), (r * .5, h + 13)], 7, q, c=(X, 0, z), lean=(sn * 45, 0), hem=lambda A: 3 * np.sin(A * 7 + i), amp=.10, tint=lambda A, t, b: np.where((t < .18)[:, None], np.array(rgb(gd if i else rd)), b)) # 肩の外套
    s.gem(M(10, 0, 43), 2.6, 5.6, '#c86aff', (1, 0, .3)); s.tube([M(9.4 * math.cos(a), 11 * math.sin(a), 44 - 1.6 * math.cos(a)) for a in np.linspace(-2, 2, 13)], [1] * 13, gd, 'gold', 6, 2)
    # 大鎌。柄を両手で握る
    a = math.radians(97 + p.wind * 20 - p.hit * 88 + p.hurt * 6 + w * 1.4); d = unit(V3(math.cos(a), -.06, math.sin(a))); u = unit(np.cross((0, 1, 0), d)); r0 = M(15 - p.hit * 1 - p.wind * 4, -14, 34 + p.wind * 4 + p.hit * 3); r1 = r0 - d * 17 + V3(2, 7, 0); d = unit(r0 - r1); a0, a1 = r1 - d * 13, r0 + d * 41; s.tube([a0, a1], [1.5, 1.5], '#6c4a7c', 'wood', 9, 2); s.ball(a0, 2.4, gd, 'gold', 10); [s.tube([a0 + d * (k * 1.) - d * 1.2, a0 + d * (k * 1.) + d * 1.2], [2.1, 2.1], gd, 'gold', 9, 1) for k in (10, 38, 66)]
    u = unit(np.cross((0, 1, 0), d)); poly = [(-7, 2), (-4, 7), (4, 9.4), (15, 8.6), (26, 3.4), (34, -6), (38, -18), (31, -8.4), (22, -2.6), (12, -.6), (3, -2.6), (-4, -3)]; cut = lambda x, y: y < 1.4 - .0135 * np.maximum(x - 4, 0) ** 2 * 1.25
    for k in (-1, 1): panel(s, poly, plane(a1 - d * 2 + V3(0, k * .8, 0), u, d), paintby('#b4c0e4', (lambda x, y: y > 5.6 - .0125 * np.maximum(x - 8, 0) ** 2 * 1.5, '#7480b8'), (cut, '#f0f8ff'), (lambda x, y: np.hypot(x - 1, y - 2.6) < 2, '#c86aff')), 'steel', res=.5, sub=2)
    s.ball(a1 + d * 1, 3.2, gd, 'gold', 12); s.tube([a1 - u * 3 + d * 1, a1 - u * 9 + d * 4, a1 - u * 12 + d * 1], [2, 1.5, .2], gd, 'gold', 8, 3)
    for y, h in ((-1, r0), (1, r1)): # 袖と骨の手
        o = M(1, y * 14, 41); e = unit(h - o); L = np.linalg.norm(h - o); s.lathe([(0, 0), (6, 0, rb), (6.4, L * .4, rb), (8.4, L * .78, rd), (9, L * .84, lt), (6.6, L * .78, '#17112e'), (0, L * .5, '#17112e')], rb, 'cloth', o, e, 16); s.tube([o + e * L * .7, h - e * 1.4], [1.7, 1.4], bn, 'bone', 7, 2); s.ball(h, 2.6, bn, 'bone', 10); [s.tube([h + d * t * 1.5 + e * 1.6, h + d * t * 1.7 + e * 2.4 + V3(0, 1.4 * -y, 0), h + d * t * 1.6 + e * .6 + V3(0, 3 * -y, 0)], [1, .9, .5], bn, 'bone', 6, 2) for t in (-1, 0, 1)]
    for i in range(7): b = 2 * math.pi * i / 7; t = (p.t + i * .37) % 1; o = V3(X - 5 + math.cos(b) * 15, math.sin(b) * 13, z - 4 + 3 * math.sin(2 * math.pi * (p.t + i * .2))); s.ball(o, 3.4 - .3 * (i % 3), ('#5a4c9c', '#7c6cc8')[i % 2], 'slime', 10, (1.4, 1, .6)) # 足元の霧
    s.mark('head', H(3, 0, 0))

def houndhead(s, hd, yaw, k, cols, op, ear=0., pitch=0.):
    """犬の頭。cols は (地, 明, 目)。op は口の開き（度）"""
    md, lt, ey = cols; H = turned(hd, yaw, k, pitch); c = Clay(.45, 1.6 * k); j = math.radians(8 + op); c.ball(H(0, 0, 0), np.array((5, 4.8, 4.4)) * k, md); c.rod(H(2, 0, -.4), H(10, 0, -1.4), 3 * k, 1.7 * k, lt, k=1.6 * k); c.ball(H(10.8, 0, -.6), np.array((1.2, 1.3, 1.1)) * k, '#141428', k=.3); q = lambda r, h: H(1.4 + r * math.cos(j), 0, -2.4 + h - r * math.sin(j)); c.rod(H(1.4, 0, -2.6), q(8, 0), 2.1 * k, 1.1 * k, lt, k=.5); c.rod(H(3, 0, -2.4), q(7.4, .7), 1.1 * k, .7 * k, '#a83a5c', k=.1)
    for y in (-1, 1): c.rod(H(-1.4, y * 2.6, 2.4), H(-3.4 - ear * 3, y * 4.4, 11 - ear * 3), 2.4 * k, .3 * k, md, k=.6, flat=((1, 0, .3), .55)); c.rod(H(.6, y * 3, 2.7), H(4.6, y * 2.1, 1.2), .95 * k, .6 * k, mix(md, '#141430', .4), k=.4)
    s.clay(c); a = H(1, 0, 0) - H(0, 0, 0)
    for y in (-1, 1): e = H(3.2, y * 3.1, 1); s.ball(e, 1.25 * k, ey, 'eye', 10, (1.1, .9, .8)); s.ball(e + unit(a + (H(0, y * .6, 0) - H(0, 0, 0))) * 1.0 * k, .55 * k, '#101028', 'dark', 7); up = unit(H(0, 0, 1) - hd); spikes(s, [H(x, y * (2.2 - x * .11), -2.4) for x in (5.4, 7.6, 9.4)], -up + a * .05, 2.4 * k, .62 * k, '#f8fbff'); spikes(s, [q(x, .4) + (H(0, y * (1.7 - x * .08), 0) - hd) for x in (4.6, 6.8)], up, 1.8 * k, .55 * k, '#f8fbff')
    return H
@foe(112, foot=10, turn=-34, tilt=9, cx=1)
def twinhound(s, p):
    """三日月の双頭犬。冷気のたてがみをまとう、二つの頭を持つ藍色の犬"""
    B = p.b * .7; X = -7 - p.wind * 5 + p.hit * 6 - p.hurt * 4; low = p.wind * 5; hz = 34 + B - low + p.hit * 2; pz = 32 + B * .6 - p.wind; md, dk, lt, ic = '#445490', '#28305c', '#7c94d0', '#a8ecff'; c = Clay(.5, 2.4)
    c.ball((X + 9, 0, hz), (11, 11, 11.4), md); c.ball((X - 4, 0, hz - .6), (11, 7.6, 8.4), md); c.ball((X - 16, 0, pz), (8.6, 7.8, 8.6), md); heads = []
    for y in (-1, 1):
        hd = V3(X + 25 + p.hit * 4 * (1 if y < 0 else .6) + (y < 0) * 1, y * 9.4, hz + (10 if y < 0 else 17) + B * .5 * y - p.wind * (6 if y < 0 else -3) - p.hit * (2 if y < 0 else 6)); heads.append(hd); c.limb([(X + 10, y * 4, hz + 2), (X + 17, y * 7.4, hz + (5 if y < 0 else 9)), hd - (2, 0, 1)], [9, 7.4, 6.4], md)
        st = p.hit * 9 * (1 if y < 0 else .3); f = X + 11 + y * 2; c.limb([(f - 1, y * 6.8, hz - 4), (f - 2 + st * .4, y * 8, hz - 15 + low * .5), (f + st, y * 8, 3.6)], [6.6, 3.8, 2.7], [md, dk]); c.ball((f + 2 + st, y * 8, 2.2), (4.6, 3.8, 2.3), dk)
        r = X - 17 - y * 2.4; c.limb([(r, y * 6, pz - 1), (r + 5, y * 7.6, pz - 13), (r - 4, y * 7.6, 12), (r - 1.6, y * 7.6, 3.4)], [8, 4.8, 2.5, 2.4], [md, dk]); c.ball((r + 1, y * 7.6, 2.2), (4.6, 3.6, 2.2), dk)
    w = p.wave(.1) * 3; c.limb([(X - 22, 0, pz + 3), (X - 31, w * .4, pz + 5), (X - 37, w, pz + 13), (X - 36, w * 1.6, pz + 24)], [3, 3.6, 3.6, .8], [md, lt])
    k = s.clay(c, tint=lambda v, n, q: np.where(same(q, md), shade(v, 10, 46, (dk, '#384680', md, '#5c70b0'), .08), q)); up = lambda v: v[:, 2] > hz - 2
    fur(s, k, 110, lambda v, n: up(v) * (v[:, 0] > X + 3) * (v[:, 0] < X + 20), (-1, 0, -.35), 9, 2.4, '#5c74bc', lift=.42); fur(s, k, 46, lambda v, n: up(v) * (v[:, 0] > X + 12) * (v[:, 0] < X + 23), (-1, 0, -.2), 9, 2.4, ic, lift=.5); fur(s, k, 40, lambda v, n: (v[:, 0] > X + 12) * (v[:, 2] < hz + 5) * (v[:, 2] > hz - 9) * (n[:, 0] > .2), (-.4, 0, -1), 8, 2.3, '#dceaff', lift=.25)
    fur(s, k, 70, lambda v, n: (v[:, 0] < X + 1) * (v[:, 2] > 22) * (np.abs(n[:, 1]) > .2), (-1, 0, -.6), 6.6, 1.9, lift=.22); fur(s, k, 30, lambda v, n: v[:, 0] < X - 27, (-.6, 0, .8), 7.6, 2.2, '#8ab8ec', lift=.35)
    for i, (hd, y) in enumerate(zip(heads, (-1, 1))):
        op = p.hit * 34 + p.hurt * 14 + (p.wind * 20 if y > 0 else 0) + 6; H = houndhead(s, hd, -14 if y < 0 else 6, 1.62, (md, lt, '#ffe06a' if y < 0 else '#8af0ff'), op, p.wind * .8, -p.wind * 26 * (y > 0)); moon(s, H(1.6, 0, 9.4), H(0, 0, -1) - hd, H(0, 1, 0) - hd, 7, .42, .84, PALE, '#fff8d8', 'gold', 1.4)
        if p.wind: s.ball(H(12, 0, -4), 2.6, '#e0fcff', 'glow', 10)
    s.tube([V3(X + 12.6 + 3 * math.cos(a), 12.4 * math.cos(a), hz + 1 + 11.6 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 25)], [1.5] * 25, GOLD, 'gold', 7, 1); s.gem((X + 19, -4, hz - 7), 2.8, 6.4, ic, (.7, -.4, -.6)) # 首輪
    for x, yy, h, r in ((-16, -7.6, 3, 4.2),): moon(s, (X + x, yy - .6, pz + h), (-.7, 0, -.7), (-.7, 0, .7), r, .45, .85, ic, ic, 'glow', .8, .4)
    s.mark('head', heads[0]); s.mark('mouth', heads[0] + (14, 0, -4))

@foe(112, foot=11, turn=-38, tilt=10, cx=0)
def sphinx(s, p):
    """月詠みの獅身像。青と金の頭巾を戴き、両目が青白く光る石造りの獅身像"""
    B = p.b * .4; X = -4 - p.wind * 2 + p.hit * 4 - p.hurt * 3; st, dk, lt, bl, gd = '#a4a8bc', '#666e94', '#d0d2dc', '#3458b4', '#e4b040'; W = dict(mat='stone'); c = Clay(.52, 2); z = 4
    c.box((X + 2, 0, 2), (31, 17, 2.4), dk, r=1, group=9, **W); c.box((X + 2, 0, 4.2), (29, 15.6, .9), gd, r=.5, mat='gold', group=10)
    c.ball((X - 14, 0, z + 11), (14, 13, 11), st, **W); c.limb([(X - 12, 0, z + 14), (X, 0, z + 20 + B), (X + 9, 0, z + 25 + B)], [10, 10, 11], st, **W); c.ball((X + 13, 0, z + 23 + B), (7.4, 9.4, 11), lt, k=1.6, **W)
    for y in (-1, 1): c.ball((X - 9, y * 11.4, z + 8), (12, 5.6, 8.4), st, group=1 + (y > 0), **W); c.box((X + 1, y * 14, z + 3), (9.4, 4.4, 3), lt, r=2, group=1 + (y > 0), k=1, **W); up = (p.wind * 24 - p.hit * 1) * (y < 0); f = (p.hit * 6 - p.wind * 1) * (y < 0); c.limb([(X + 11, y * 9, z + 21), (X + 14 + f, y * 9.4, z + 12 + up * .8), (X + 17 + f * 1.4, y * 9.4, z + 3.4 + up)], [6.4, 5, 4.6], st, group=3 + (y > 0), **W); c.box((X + 21 + f * 1.4, y * 9.4, z + 3 + up), (6.4, 5, 3.2), lt, r=2, group=3 + (y > 0), k=1, **W); [c.rod((X + 25 + f * 1.4, y * 9.4 + t * 3, z + 2.4 + up), (X + 28.4 + f * 1.4, y * 9.4 + t * 3, z + 1.4 + up), 1, .3, gd, mat='gold', group=5) for t in (-1, 0, 1)]
    def rock(v, n, q): m = same(q, st) | same(q, lt); r = np.where((noise3(v * .16, 3) > .60)[:, None], q * .88, q); r = np.where((np.abs(noise3(v * .11, 9) - .5) < .010)[:, None], np.array(rgb('#5a6084')), r); return np.where(m, r, q)
    k = s.clay(c, tint=rock); hd = V3(X + 15 + p.hit * 2, 0, z + 48 + B * 1.4); H = turned(hd, -20, 1.5, p.hit * 8 - p.wind * 5)
    h = Clay(.5, 1.2); h.rod((X + 12, 0, z + 34), H(-.6, 0, -4), 6.4, 5.6, st, **W); h.ball(H(-2.4, 0, 2.4), np.array((7.4, 8.8, 8.4)) * 1.5, bl, group=1, mat='cloth'); [h.limb([H(-1, y * 7.4, 3), H(-1.4, y * 9.6, -4), H(.4, y * 7.2, -13)], np.array([3, 3.6, 2.4]) * 1.5, bl, group=1, mat='cloth', k=2) for y in (-1, 1)]; h.ball(H(6.4, 0, -.6), np.array((6.4, 6.9, 7.2)) * 1.5, bl, group=1, cut=True, k=.4)
    fwd = unit(H(1, 0, 0) - hd); upv = unit(H(0, 0, 1) - hd)
    def cloth(v, n, q): t = (v - hd) @ upv / 1.5; r = np.abs((v - hd) @ unit(H(0, 1, 0) - hd)) / 1.5; return np.where(same(q, bl) & (((t * 1.0 - r * .35 + 60) % 3.4) < 1.5)[:, None], np.array(rgb(gd)), q)
    s.clay(h, tint=cloth); n0 = count(s); face(s, turned(hd, -20, 1, p.hit * 8 - p.wind * 5), '#c4c8d6', '#c8f4ff', line='#3c4470', mouth='#6a7098', brow='#3458b4', white='#8ae4ff'); zoom(s, n0, hd, 1.5)
    if p.wind: [s.ball(turned(hd, -20, 1.5)(6.4, y * 2.72, -.2), 2.6, '#e4fbff', 'eye', 10, (.6, 1, 1.2)) for y in (-1, 1)]
    s.tube([H(6.6 * math.cos(a) * 1.02, 7 * math.sin(a), 5.2) for a in np.linspace(-1.5, 1.5, 11)], [1.7] * 11, gd, 'gold', 7, 2); s.tube([H(7, 0, 5), H(8.4, 0, 7.4), H(7.4, 0, 9.4), H(9, 0, 11)], [1.6, 1.5, 1.7, 1.2], gd, 'gold', 8, 3); s.ball(H(9.4, 0, 11), 2, MOON, 'gem', 10); s.tube([H(5.6, 0, -7), H(6.4, 0, -10), H(7.4, 0, -14)], [1.7, 1.9, 1.3], bl, 'cloth', 8, 3)
    for i, (r, q) in enumerate(((11, gd), (9.4, bl), (7.8, gd))): s.tube([V3(X + 15 + r * .74 * math.cos(a), r * 1.06 * math.sin(a), z + 31 + B - 6.4 * math.cos(a) - (11 - r) * -.9) for a in np.linspace(-1.6, 1.6, 13)], [1.4] * 13, q, 'gold' if q == gd else 'cloth', 7, 2) # 首飾り
    f = p.wave(.1) * 2 + p.wind * 14 - p.hit * 6
    for y in (-1, 1): featherwing(s, (X + 1, y * 9, z + 27), y, 40 + f, 40, 1.22, ('#6c78a4', '#465080', '#98a4c4', '#c8d0e0', gd), rim=bl, res=.5)
    w = p.wave(.3) * 1.4; T = s.tube([(X - 26, 0, z + 5), (X - 33, w * .3, z + 9), (X - 34, w * .8, z + 18), (X - 30, w, z + 25)], [2.4, 2.1, 1.9, 1.7], st, 'stone', 8, 5); s.gem(T[-1], 3.2, 8, bl, (.4, 0, 1))
    moss(s, k, 60, lambda v, n: (n[:, 2] > .7) * (v[:, 0] < X + 4) * (fbm3(v * .14, 3) > .48), ('#2c4a5c', '#3f7a74', '#74b490'), 2.8, 1.3)
    s.mark('head', H(3, 0, 0)); s.mark('mouth', H(7, 0, -3))

@foe(118, foot=8, turn=-32, tilt=9, cx=0)
def nightmare(s, p):
    """夜駆けの黒馬。青紫の炎のたてがみをなびかせる、漆黒の馬"""
    X = -7 - p.wind * 5 + p.hit * 6 - p.hurt * 4; z = 36 - p.wind * 2 + p.hit * 3; bk, md, dk = '#322e54', '#26223f', '#1c1830'; F = ('#4a34d8', '#6a8cff', '#d0f0ff'); c = Clay(.48, 2.2)
    hd, nose, H, N = horse(c, p, X, z, bk, md, dk, '#8a90c0', 1.04); k = s.clay(c, tint=lambda v, n, q: np.where(same(q, bk), shade(v, 16, 58, ('#221e3c', '#322e54', '#423e70', '#5a5490'), .08), q))
    N = curve(np.array([np.append(q, 0)[:3] for q in N]), 1., 5)[0]
    for i, q in enumerate(N[::2]): r = 7.6 - 3.4 * i / (len(N) / 2); d = V3(-.72, 0, .7); b = q + d * r * .9; flame(s, b, 13 + 3 * math.sin(i * 1.7), 3.1, F, p.t * 2 + i * .23, -1.05 - p.hit * .3 - p.wind * .1) # 炎のたてがみ
    flame(s, H(-1, 0, 4), 11, 2.6, F, p.t * 2 + .5, -.7)
    for i in range(6): t = i / 5; b = V3(X - 23 - t * 9, 0, z + 5 + math.sin(t * 2.6) * 5 + p.wave(t * .4) * 1.4); flame(s, b, 15 - abs(t - .5) * 6, 3.4, F, p.t * 2 + i * .29, -1.25 - t * .3)
    for y in (-1, 1): s.ball(H(3, y * 3.4, .8), 1.7, '#8af4ff', 'eye', 10, (1.1, .8, .9)); s.ball(H(3.4, y * 3.9, 1), .7, '#ffffff', 'eye', 7); s.tube([H(-1, y * 3, 3), H(4.6, y * 3.2, 2.4)], [.9, .5], dk, 'dark', 5, 2)
    st = [(12 + y * 2 + p.hit * 9 * (1 if y < 0 else .3), y, (p.hit * 7 + p.wind * 3) * (y < 0)) for y in (-1, 1)] + [(-18 - y * 2, y, 0) for y in (-1, 1)]
    for i, (x, y, h) in enumerate(st): o = V3(X + x * 1.04, y * 6, 4 + h); [flame(s, o + V3(math.cos(a) * 2.4 - 1, math.sin(a) * 2.2, 0), 7.4, 1.8, F, p.t * 2 + i * .3 + a, -.7) for a in (.6, 2.6, 4.6)] # 蹄の炎
    s.tube([H(9 - 1. * abs(math.sin(a)), 2.9 * math.cos(a), -.4 + 2.9 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 13)], [.65] * 13, SILVER, 'steel', 6, 1); s.tube([H(1.4, 4.1 * math.cos(a), 4.1 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 15)], [.65] * 15, SILVER, 'steel', 6, 1); moon(s, H(4.6, 0, 4.6), H(0, 0, -1) - hd, H(0, 1, 0) - hd, 3.6, .42, .84, PALE, '#fff8d8', 'gold', 1)
    R = np.random.RandomState(4); [s.ball((X + x, y, z + h), .8, '#d0f0ff', 'glow', 7) for x, y, h in ((-14, -7.4, 4), (-9, -7, 1), (-4, -7, 4.4), (1, -7.2, .6), (9, -7.8, 3.4))]
    if p.hit: [s.ball(H(13 + i * 2.4, (i % 3 - 1) * 1.4, -2 - i * .6), 2 - i * .3, F[1], 'fire', 8) for i in range(4)]
    s.mark('head', hd); s.mark('mouth', nose)

@foe(162, foot=10, turn=-44, tilt=8, colors=64, cx=2)
def moonpriest(s, p):
    """月蝕の巫王。黒い月と金の光輪を背負い、月の刃を従える祭殿の主"""
    X = -5 - p.wind * 3 + p.hit * 5 - p.hurt * 4; z = 10 + p.b * 1.3; ln = p.hit * 8 - p.wind * 7 - p.hurt * 6; M = lambda *q: c_at(X, z, ln, q); nv, dn, wh, gd, sk, ic = '#3a3a94', '#221e54', '#dce4f8', '#e8b440', '#f4e0e4', '#8ae4ff'; w = p.wave(.1); sn = math.sin(math.radians(ln)); first = count(s); ph = p.t * 2 * math.pi
    # 背後の月蝕
    o = M(-9, 0, 47); A = np.linspace(0, 2 * math.pi, 41); f, sd, up = V3(1, 0, 0), V3(0, 1, 0), V3(0, 0, 1); R = 19 + p.wind * 1.6; E = lambda r, a, x=0.: o + f * x + (sd * math.cos(a) + up * math.sin(a)) * r
    panel(s, [(math.cos(a) * R, math.sin(a) * R) for a in A[:-1]], plane(o, sd, up), paintby('#17112e', (lambda u, v: np.hypot(u - 4, v + 3) > R * .86, '#2c2458')), 'cloth', res=.5, sub=1); s.tube([E(R + .4, a, .3) for a in A], [1.5] * 41, '#ffe48a', 'glow', 7, 1); s.tube([E(R + 2.6, a) for a in A], [1.1] * 41, gd, 'gold', 7, 1)
    for i in range(16):
        a = 2 * math.pi * i / 16 + math.pi / 2; L = (9 if i % 4 == 0 else 6 if i % 2 == 0 else 3.6) + p.wind * 2; s.tube([E(R + 2.4, a), E(R + 3 + L * .5, a + .02), E(R + 3 + L, a)], [1.6 if i % 2 == 0 else 1.1, 1, .1], gd if i % 2 == 0 else '#ffe48a', 'gold', 7, 2)
        if i % 4 == 2: s.ball(E(R + 3, a, 1), 1.7, ic, 'gem', 9)
    # 衣
    hem = lambda A: 2.6 * np.sin(A * 6 + 1) + 1.6 * np.sin(A * 4 + ph); gown(s, [(17, -6), (15, 0), (11, 10), (7.4, 20), (6, 28)], 9, nv, c=(X - 1, 0, z), lean=(sn * 28 + 1, 0), hem=hem, amp=.16, ph=w * .5, tint=striped(wh, .34, gd, gd, dn, 9)); gown(s, [(14, -3), (6, 22)], 9, '#17112e', c=(X - 1, 0, z), hem=hem, amp=.12)
    c = Clay(.45, 1.4); c.push((X, 0, z), ry=ln); c.limb([(0, 0, 26), (.4, 0, 33), (1, 0, 40)], [5.6, 6, 5.4], nv, mat='cloth'); c.ball((1, 0, 38.4), (5.6, 8.6, 5), nv, mat='cloth'); c.rod((1, 0, 42), (1.6, 0, 46), 2.3, 2.1, sk, mat='face', group=1); c.pop(); s.clay(c)
    panel(s, [(-2.6, 15), (2.6, 15), (3.4, 0), (4.4, -14), (0, -18), (-4.4, -14), (-3.4, 0)], plane(M(7.6, 0, 24), (0, 1, 0), unit(M(-.12, 0, 1) - M(0, 0, 0))), paintby(wh, (lambda u, v: np.abs(u) > 2.1 + np.maximum(-v, 0) * .05, gd), (lambda u, v: (np.hypot(u, v + 9) < 1.9) & (np.hypot(u - .9, v + 8.4) > 1.5), '#5a5ac8'), (lambda u, v: np.hypot(u, v - 1) < 1.2, '#5a5ac8')), 'cloth', res=.36) # 前垂れ
    s.tube([M(.6 + 6.2 * math.cos(a), 6.4 * math.sin(a), 28.4) for a in np.linspace(0, 2 * math.pi, 17)], [1.7] * 17, gd, 'gold', 7, 2); s.gem(M(7.4, 0, 28.4), 2.1, 4.4, ic, (1, 0, 0))
    s.lathe([(0, 4), (11.4, -3, gd), (12, -1.8, gd), (8, 2.4, dn), (4.6, 5.4, gd), (4, 6, gd)], dn, 'cloth', M(.6, 0, 39), unit(M(0, 0, 1) - M(0, 0, 0)), 20); s.ball(M(9, 0, 38), 1.9, '#ffe48a', 'glow', 10)
    for y in (-1, 1): s.tube([M(0, y * 9, 40), M(-2, y * 14, 44), M(-1, y * 17, 50)], [3, 2.2, .2], gd, 'gold', 8, 4) # 肩の月飾り
    # 腕と袖
    hs = [M(12 + p.hit * 8 - p.wind * 9, -13 - p.wind * 7, 31 + p.wind * 20 + p.hit * 3 + w * .5), M(12 + p.hit * 5, 13.4, 36 + p.wind * 12 - w * .5)]
    for y, h in zip((-1, 1), hs):
        a = M(.6, y * 8, 39); d = unit(h - a); L = np.linalg.norm(h - a); s.lathe([(0, 0), (3.8, 0, nv), (4.2, L * .4, nv), (6.6, L * .82, dn), (7.2, L * .88, gd), (6.4, L * .92, gd), (4.6, L * .78, '#17112e'), (0, L * .6, '#17112e')], nv, 'cloth', a, d, 16); s.tube([a + d * L * .6, h], [1.6, 1.4], sk, 'face', 8, 2); s.ball(h, 2, sk, 'face', 10); [s.tube([h, h + unit(d * .8 + V3(.2, t * .34, .34)) * 3.6], [.8, .45], sk, 'face', 6, 2) for t in (-1, 0, 1)]
        e = h * .86 + a * .14; panel(s, [(-4.4, 0), (4.4, 0), (5.4, -9), (3, -16), (0, -13), (-3.4, -17), (-5.4, -9)], plane(e + V3(-1, 0, -5), unit(V3(.9, y * .4, 0)), (.04 * w - .1, 0, 1)), paintby(dn, (lambda u, v: v < -11.4 + np.abs(u) * .1, gd), (lambda u, v: np.abs(u) < .8, '#4a4ab0')), 'cloth', res=.42)
    q = hs[0] + V3(4 + p.hit * 4, -1, 5.4); r = 4.2 + p.wind * 2.4; s.ball(q, r, '#fff0b0', 'glow', 18); s.ball(q + V3(-.6, -r * .5, r * .3), r * .3, '#ffffff', 'glow', 8); s.tube([q + r * 1.5 * V3(math.cos(a), .3 * math.sin(a), math.sin(a) * .5) for a in A], [.42] * 41, gd, 'gold', 5, 1) # 満月
    q = hs[1] + V3(3 + p.hit * 6, 1, 6); moon(s, q, (.2, .3, -1), (.6, .8, .3), 5.4, .42, .82, ic, '#e8fbff', 'glow', 1.2) # 半月
    # 頭
    H = turned(M(2.6, 0, 52.4 + p.b * .3), -18, 1, p.hit * 7 - p.wind * 4); face(s, H, sk, '#a05cf0', line='#2c2050', mouth='#a84878', open_=p.hit * .9 + p.wind * .4); locks(s, H, ('#7c8cc4', '#c0ccf0', '#eef4ff'), back=32, side=17, sway=p.t, spread=7, bang=3)
    s.tube([H(1 + 6.2 * math.cos(a), 7.8 * math.sin(a), 6.2 - .6 * math.cos(a)) for a in np.linspace(-2, 2, 13)], [1.2] * 13, gd, 'gold', 7, 2); [s.tube([H(1 + 6 * math.cos(a), 7.4 * math.sin(a), 6.4), H(.6 + 6.6 * math.cos(a), 8.4 * math.sin(a), 6.4 + L)], [1.2, .15], gd, 'gold', 7, 2) for a, L in ((-1.5, 8), (-.8, 6), (.8, 6), (1.5, 8))]
    moon(s, H(6.6, 0, 12.6), H(0, 0, -1) - H(0, 0, 0), H(0, 1, 0) - H(0, 0, 0), 6, .42, .84, '#ffe48a', '#fff8d8', 'gold', 1.2); s.ball(H(6.8, 0, 13.4), 2, '#c86aff', 'gem', 10); s.ball(H(7.2, 0, 4), .8, '#c86aff', 'eye', 8)
    for y in (-1, 1): s.tube([H(1, y * 7.8, -1.6), H(1, y * 8.2, -5)], [.6, .6], gd, 'gold', 5, 2); s.ball(H(1, y * 8.2, -6), 1.2, ic, 'gem', 8)
    # 周囲を巡る月の刃
    for i in range(4):
        a = 2 * math.pi * (i + p.t) / 4 + .5; r = 25 + p.wind * 2; c0 = V3(X + math.cos(a) * 13 + p.hit * 12, math.sin(a) * r * 1.0, z + 17 + 5 * math.sin(a * 2)); a2 = a * 2 + p.hit * 2; U = V3(.35 * math.cos(a2), math.cos(a2), math.sin(a2)); moon(s, c0, U, V3(0, -math.sin(a2), math.cos(a2)), 5.4, .44, .84, '#a8c0ff', '#f0f8ff', 'glow', 1)
    Z = zoom(s, first, (X, 0, 6), 1.52); s.mark('head', Z(H(0, 0, 0))); s.mark('mouth', Z(H(6, 0, -4)))
