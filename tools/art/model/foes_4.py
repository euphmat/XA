# 地下16〜20階　月影の祭殿の敵
import math
import numpy as np
from kit3 import *
from clay import Clay
from foe import foe
from parts import *
SILVER, DARK, GOLD, MOON = '#a8b4d0', '#4a5480', '#dcaa48', '#8ae4ff'

def c_at(X, z, ry, q): a = math.radians(ry); return V3(X + q[0] * math.cos(a) + q[2] * math.sin(a), q[1], z - q[0] * math.sin(a) + q[2] * math.cos(a))
def hood(s, c, r, h, col, n=8): s.lathe([(0, h), (r * .16, h * .94), (r * .42, h * .62), (r * .8, h * .3), (r, 0), (r * .92, -.6), (0, -.6)], col, 'steel', c, (0, 0, 1), n, smooth=False)

@foe(60, foot=5, turn=-40, tilt=10)
def wisp(s, p):
    """幽灯。青い炎の霊が宿る、祭殿の吊り灯籠"""
    X = -p.wind * 3 + p.hit * 5 - p.hurt * 3; z = 13 + p.b * 1.5; sw = math.radians(p.wave(.1) * 5 - p.wind * 12 + p.hit * 18); U = (math.sin(sw), 0, math.cos(sw)); M = lambda *q: V3(X + q[0] * math.cos(sw) + (q[2] - z) * math.sin(sw), q[1], z + (q[2] - z) * math.cos(sw) - q[0] * math.sin(sw))
    s.lathe([(0, 0), (7, 0), (11, 1.4), (11.6, 3.2), (9.8, 4), (0, 4)], DARK, 'steel', M(0, 0, z), U, 8, smooth=False); s.lathe([(11.7, 1.8), (12.3, 2.5), (11.7, 3.2)], GOLD, 'gold', M(0, 0, z), U, 8, smooth=False)
    for i in range(8): a = (i + .5) / 8 * 2 * math.pi; s.tube([M(math.cos(a) * 9.8, math.sin(a) * 9.8, z + 3.6), M(math.cos(a) * 9.8, math.sin(a) * 9.8, z + 19)], [.8, .8], GOLD, 'gold', 6, 2)
    s.lathe([(0, 10), (2.4, 9), (5, 5.6), (11, 2.6), (15, 0), (14, -.8), (0, -.6)], DARK, 'steel', M(0, 0, z + 19.4), U, 8, smooth=False); s.lathe([(15.1, -.8), (15.6, 0), (15.1, .5)], GOLD, 'gold', M(0, 0, z + 19.4), U, 8, smooth=False); s.lathe([(0, 4.4), (1.2, 3.4), (2, 1.6), (1, 0), (0, 0)], GOLD, 'gold', M(0, 0, z + 28.8), U, 12)
    r = Clay(.34, .4); r.ring(M(0, 0, z + 34.6), 2.4, .75, GOLD, rx=90, mat='gold'); s.clay(r)
    for i in range(8): a = (i + .5) / 8 * 2 * math.pi; q = M(math.cos(a) * 14.6, math.sin(a) * 14.6, z + 18.6); s.tube([q, q + V3(math.cos(a), math.sin(a), .8) * 2.4, q + V3(math.cos(a) * 3, math.sin(a) * 3, 3)], [1, .8, .2], GOLD, 'gold', 6, 3)
    k = 1 + p.wind * .12 + p.hit * .2; flame(s, M(0, 0, z + 4.4), 14.6 * k, 6.6 * k, ('#2c62e8', '#4fb4ff', '#d8f6ff'), p.t * 2, p.hit * .3)
    for y in (-1, 1): e = M(0, 0, z + 11) + scr(s, y * 2.5, 0, 9.6); s.ball(e, 1.35 - p.hurt * .6, '#1a2468', 'dark', 10, (.8, .8, 1.35))
    s.ball(M(0, 0, z + 7.8) + scr(s, 0, 0, 9.6), .7 + p.hit * .9, '#1a2468', 'dark', 8)
    for j, (a, L) in enumerate(((-2.4, 9), (-1.7, 12), (-1, 10), (-.3, 12), (.5, 9))): # 下へ垂れる炎と房
        o = M(math.cos(a) * 7, math.sin(a) * 7, z + .4); w = p.wave(j * .2) * 1.5; s.tube([o, o + V3(w * .4, 0, -L * .4), o + V3(w, 0, -L)], [1.7, 1.15, .1], '#4f8cf4' if j % 2 else '#8ad4ff', 'fire', 8, 4)
    for j in range(4): a = 2 * math.pi * (p.t + j / 4); s.ball((X + math.cos(a) * 20, math.sin(a) * 9 - 4, z + 12 + math.sin(a * 2 + j) * 4 + j * 2.4), 1.35, '#8ae4ff', 'fire', 8, (1, 1, 1.4))
    s.mark('head', M(5, 0, z + 11))

@foe(64, foot=5, turn=-52, tilt=8)
def owl(s, p):
    """月読みの夜梟。額に三日月を戴く、藍色の梟"""
    X = -p.wind * 3 + p.hit * 6 - p.hurt * 4; z = 30 + p.b * 1.8 + p.wind * 3 - p.hit * 1; f = p.wave(.1) * .5 + p.wind * .9 - p.hit * .5; nv, md, lt, cr = '#38447c', '#6478b4', '#a4b8e4', '#eceefa'; c = Clay(.36, 1.2)
    c.ball((X - 1, 0, z - 4), (8, 8.4, 11), md); c.ball((X + 2.4, 0, z - 4.6), (6.4, 7, 9.4), cr, k=.8); c.ball((X + 1.6, 0, z + 8.4), (8.6, 9.8, 8), md)
    for y in (-1, 1): c.ball((X + 6.2, y * 4.2, z + 8), (3.8, 4.5, 4.8), cr, k=.5); c.rod((X + 2.6, y * 6, z + 13.4), (X + .4, y * 10.4, z + 19.4), 2.2, .3, nv, k=.6)
    c.limb([(X - 5, 0, z - 9), (X - 8, 0, z - 14), (X - 9, 0, z - 20)], [4.4, 4.6, 2.4], nv, mat='skin'); k = s.clay(c)
    for y in (-1, 1): # 翼
        up = math.radians(28 + f * 30); o = V3(X - 1, y * 6.4, z + 1); U = V3(-.16 - p.wind * .2, y * math.cos(up), math.sin(up)); V = V3(-.08, 0, 1); poly = [(0, 3), (6, 6.4), (13, 7.4), (18, 5.4)] + [(20.6, 3), (19.4, .4), (20.4, -2.6), (17.6, -4), (17.4, -8), (13.6, -8), (12.4, -12), (8.6, -10.6), (6.4, -13.4), (3.4, -10.6), (0, -9)]
        rib = lambda u, v: (np.abs((u + v * .16) % 3.5 - 1.75) < .28) & (v < 1); panel(s, poly, plane(o, U, V), paintby(nv, (rib, '#262e5c'), (lambda u, v: v > -3.4 + np.abs((u % 3.5) - 1.75) * .7, md), (lambda u, v: v > .6 + np.abs((u % 3) - 1.5) * .8, lt), (lambda u, v: v > 4.4 + np.abs((u % 2.6) - 1.3) * .7 - .06 * u, cr)), 'skin', res=.36, sub=2)
        eye(s, (X + 9.2, y * 4.1, z + 8.4), 2.7, '#ffcc3c', '#1c1a38', side=y * .1, look=(1, 0, 0), size=.5, flat=(.7, 1, 1)); s.ball((X + 11.4, y * 4.1 - .8, z + 9.4), .5, '#ffffff', 'eye', 6)
        g = V3(X + 2 + p.hit * 9, y * 3.4, z - 14.4 + p.hit * 5); s.tube([(X + 1, y * 3.4, z - 11), g], [1.8, 1.2], '#d8a040', 'horn', 8, 3); spikes(s, [g] * 3, [(1, d * .6, -.6 + p.hit * .5) for d in (-1, 0, 1)], 4.4, .95, '#ffd880', 'horn', .5)
    s.tube([(X + 10, 0, z + 8), (X + 12.6, 0, z + 6.6), (X + 12.2, 0, z + 4)], [1.6, 1.2, .2], '#f0b040', 'horn', 8, 4)
    P = [(X + 8 - abs(y) * .2, y, z + h) for h, n in ((-1, 5), (-4.2, 6), (-7.4, 5), (-10.4, 4)) for y in np.linspace(-n, n, int(n))]; s.cards(np.array(P) + (.6, 0, 1), np.tile((1, 0, .2), (len(P), 1)), (.1, 0, -1), 2.6, 1.1, lt, 'skin', shape='scale')
    m = Clay(.3, .3); m.ball((X + 8.2, 0, z + 17.4), (1.4, 4.2, 4.2), '#ffe48a', mat='gold'); m.ball((X + 8.6, 0, z + 19.2), (2.4, 3.7, 3.7), '#ffe48a', mat='gold', cut=True, k=.1); s.clay(m)
    fur(s, k, 26, lambda v, n: (v[:, 2] > z + 12) * (n[:, 0] < .5), (-1, 0, .1), 3, 1.3, nv, lift=.3); s.cards(np.tile((X - 8, 0, z - 17), (5, 1)), np.tile((1, 0, .3), (5, 1)), np.array([(-.3, d, -1) for d in (-.8, -.4, 0, .4, .8)]), 8, 1.9, nv, 'skin', shape='feather')
    s.mark('head', (X + 6, 0, z + 8))

def plate(c, a, b, r0, r1, col, g=0, k=.5, mat='steel', flat=None): c.rod(a, b, r0, r1, col, mat=mat, group=g, k=k, flat=flat)
def rune(s, pts, r=.42, col=MOON): s.tube(pts, [r] * len(pts), col, 'glow', 6, 1)

@foe(64, foot=6, turn=-38, tilt=9)
def sentinel(s, p):
    """祭殿の石兵。月の盾と槍を構える、石造りの兵士"""
    B = p.b * .4; X = -2 - p.wind * 3 + p.hit * 4 - p.hurt * 3; st, dk, lt, bl = '#9aa4b8', '#5a6480', '#c8d0dc', '#3a58b0'; z = 18 + B - p.wind * 1.2; ln = p.hit * 8 - p.wind * 6; M = lambda *q: c_at(X, z, ln, (q[0], q[1], q[2])); c = Clay(.36, .7); W = dict(mat='stone')
    for y in (-1, 1):
        fx = X + (5 + p.hit * 4 if y < 0 else -5 - p.hit * 3); c.rod((X, y * 4.6, z - 1), (fx * .6 + X * .4, y * 6, 9.6), 3.6, 3.1, dk, **W); c.box((fx, y * 6.2, 6), (3.4, 3.3, 4.6), st, r=1.2, group=1 + (y > 0), **W); c.box((fx + 1.8, y * 6.2, 1.8), (5.2, 3.6, 1.8), dk, r=1.1, group=1 + (y > 0), **W); c.box((fx + 3, y * 6.2, 10.4), (1.9, 2.7, 1.9), GOLD, r=.8, mat='gold', group=3 + (y > 0))
    c.push((X, 0, z), ry=ln); c.box((0, 0, 1), (5.4, 7.4, 3.2), dk, r=1.4, **W); c.box((.6, 0, 10), (6.8, 9.4, 7), st, r=2.4, k=1, **W); c.box((3.4, 0, 12), (4.6, 7, 4), lt, r=1.8, k=.6, **W); c.ball((8, 0, 9.4), (1.5, 3, 3), MOON, mat='glow', group=6); c.ring((7.6, 0, 9.4), 3.3, .75, GOLD, ry=90, mat='gold', group=7)
    c.box((.6, 0, 3.4), (6.6, 8.6, 1.1), GOLD, r=.6, mat='gold', group=7); hz = 21.4; c.ball((1.4, 0, hz), (6, 5.8, 6.4), st, **W, group=8); c.box((4.6, 0, hz + 3.2), (3.4, 5.4, 1.3), lt, r=.7, ry=10, **W, group=8); c.box((6.4, 0, hz + .2), (2.4, 4.4, 1.15), '#141828', r=.3, cut=True, group=8, k=.2); c.rod((7.4, 0, hz + 3), (6.8, 0, hz - 4.6), .9, 1, lt, **W, group=8, k=.3)
    for y in (-1, 1): c.ball((-.4, y * 11.6, 14.6), (5.2, 4.4, 4.6), lt, **W, group=9 + (y > 0)); c.ring((-.4, y * 11.8, 11.8), 4.3, .75, GOLD, mat='gold', group=11 + (y > 0))
    c.pop(); cr = [M(-5, 0, hz + 3), M(-2.6, 0, hz + 9), M(3.6, 0, hz + 9.4), M(8.4, 0, hz + 5.4)]; s.clay(c)
    s.cards(np.array([M(3 - i * 1.5, 0, hz + 6 - max(0, i - 3) * .9) for i in range(9)]), np.tile((0, -1, 0.), (9, 1)), np.array([(-.35 - i * .1, 0, 1 - i * .08) for i in range(9)]), 7.4, 2, bl, 'skin', shape='feather') # 羽根飾り
    for y in (-1, 1): s.ball(M(6.9, y * 2.3, hz + .3), 1, MOON, 'eye', 10)
    e = p.hit * 9 - p.wind * 7; h0 = M(4 + e, -14, 8.6 + p.wind * 3); a = Clay(.36, .6) # 槍を持つ腕
    a.limb([M(-.4, -12.4, 12), M(-2 + e * .5, -15.4, 7), h0], [3, 2.7, 2.5], dk, mat='stone'); a.ball(h0, (3, 2.7, 3), st, mat='stone', group=1); h1 = M(10, 12, 9 + B); a.limb([M(-.4, 12, 12), M(4, 14, 8), h1], [3, 2.7, 2.5], dk, mat='stone', group=2); s.clay(a)
    q = min(1, p.wind + p.hit); d = unit(V3(.16 + q, -.12, 1 - q * .98)); t0, t1 = h0 - d * (12 + p.wind * 6 - p.hit * 4), h0 + d * (17 - p.wind * 4 + p.hit * 2); s.tube([t0, t1], [.95, .95], '#6a4a6a', 'wood', 8, 2); s.tube([t0, t0 - d * 2.6], [1.3, .2], GOLD, 'gold', 8, 2); u = unit(np.cross(d, (0, 1, 0))); s.slab([t1 + u * 2.7, t1 + d * 9.4, t1 - u * 2.7, t1 - d * 1.6], 1.1, '#d4e0f4', 'steel', n=(0, -1, 0)); s.ball(t1 - d * 1.4, 1.7, GOLD, 'gold', 10)
    n = unit(V3(1, -.34, .05)); q = h1 + n * 2.4; s.lathe([(0, 1.6, '#eaf0ff'), (4.4, 1.3, '#eaf0ff'), (4.8, 1, bl), (8.4, .3, bl), (8.8, .7, GOLD), (10, 0, GOLD), (9.4, -.9, dk), (0, -1, dk)], bl, 'steel', q, n, 24); m = Clay(.3, .3); m.ball(q + n * 1.8, (.9, 3.6, 3.6), '#ffe48a', mat='gold'); m.ball(q + n * 2.4 + (0, 1.6, 1.4), (1.6, 3.1, 3.1), '#ffe48a', mat='gold', cut=True, k=.1); s.clay(m)
    s.mark('head', M(3, 0, hz))

@foe(112, foot=10, turn=-42, tilt=9, cx=-4)
def golem(s, p):
    """月影の巨像。胸に満月を抱き、巨大な拳を持つ石の守護者"""
    B = p.b * .8; X = -3 - p.wind * 5 + p.hit * 6 - p.hurt * 4; st, dk, lt = '#7c88a8', '#454e74', '#b4bed0'; z = 26 + B - p.wind * 2; ln = p.hit * 9 - p.wind * 6; M = lambda *q: c_at(X, z, ln, q); W = dict(mat='stone'); c = Clay(.5, 1.2)
    for y in (-1, 1):
        fx = X + 3 * -y; c.rod((X, y * 10, z), (fx, y * 13, 14), 7, 6.4, dk, **W); c.box((fx, y * 13.4, 10), (7.4, 7, 8), st, r=2.6, rz=y * 6, group=1 + (y > 0), **W); c.box((fx + 3, y * 13.6, 3), (10.4, 8, 3), dk, r=1.6, group=1 + (y > 0), **W); c.box((fx, y * 13.4, 17), (8, 7.6, 1.5), GOLD, r=.8, rz=y * 6, group=3, mat='gold')
    c.push((X, 0, z), ry=ln); c.box((0, 0, 2), (10, 14, 6), dk, r=3, **W); c.box((.4, 0, 9), (10.8, 14.6, 1.7), GOLD, r=1, mat='gold', group=3); c.box((0, 0, 26), (14, 20, 14.6), st, r=5, k=2, **W); c.box((6, 0, 34), (10, 17, 7), lt, r=4, k=1.4, **W); c.ball((15, 0, 25), (5, 8.4, 8.4), '#20264c', cut=True, k=.4); c.ring((13.6, 0, 25), 8.8, 1.7, GOLD, ry=90, mat='gold', group=4)
    hz = 48; c.box((5, 0, hz), (7.4, 7.4, 8), st, r=3, group=5, **W); c.box((11, 0, hz + 3.4), (2.6, 7.4, 1.9), lt, r=1, group=5, **W); c.box((12, 0, hz - .4), (2.8, 5.8, 1.7), '#141830', r=.4, cut=True, group=5, k=.2); c.box((11.4, 0, hz - 5.4), (2.4, 4, 2.6), lt, r=1, group=5, **W); c.box((11.8, 0, hz - 1.6), (1.6, 1.2, 2.6), lt, r=.6, group=5, k=.3, **W)
    for y in (-1, 1): c.ball((0, y * 22, 35), (11, 9.6, 10.6), lt, group=6 + (y > 0), **W); c.box((0, y * 23, 27.6), (9.4, 8, 1.8), GOLD, r=1, group=3, mat='gold'); c.box((4, y * 9.4, hz + 2), (3, 2, 7), dk, r=1, group=5, **W)
    c.pop(); w = p.wave(.1) * 1
    for y in (-1, 1):
        if y < 0: e, h = p.hit * 14 - p.wind * 9, p.wind * 26 - p.hit * 6
        else: e, h = p.hit * 3 - p.wind * 3, p.wind * 8
        el = M(-1 + e * .4, y * 27.4, 14 + w + h * .5); f = M(8 + e, y * 28, -4 + w + h); c.rod(M(0, y * 24, 28), el, 6, 5.4, dk, group=8 + (y > 0), **W); d = unit(f - el); c.rod(el, f - d * 3, 6.6, 8, st, group=8 + (y > 0), k=.8, **W); c.ring(f - d * 5, 7.8, 1.5, GOLD, ry=math.degrees(math.atan2(d[0], d[2])), mat='gold', group=3); c.box(f + d * 4, (8, 7.4, 7.6), lt, r=2.8, ry=math.degrees(math.atan2(d[0], d[2])), group=10 + (y > 0), **W)
        for i in range(4): u = unit(np.cross(d, (0, 1, 0))); c.box(f + d * 10 + V3(0, (i - 1.5) * 3.7, 0) - u * 2.4, (4.2, 1.75, 2.6), st, r=1.1, ry=math.degrees(math.atan2(d[0], d[2])), group=10 + (y > 0), k=.25, **W)
    def rock(v, n, q): b = (np.abs(q - np.array(rgb(st))).sum(1) < .05) | (np.abs(q - np.array(rgb(lt))).sum(1) < .05); r = np.where((noise3(v * .16, 3) > .60)[:, None], q * .88, q); ck = (np.abs(noise3(v * .10, 9) - .5) < .010) & (noise3(v * .07, 2) > .5); r = np.where(ck[:, None], np.array(rgb('#3a4266')), r); return np.where(b[:, None], r, q)
    k = s.clay(c, tint=rock)
    g = p.wind * .5 + p.hit * .3; mo = M(12.4, 0, 25); s.ball(mo, 7.6, '#e8f6ff', 'glow', 26, (.42, 1, 1)); 
    for y, h, r in ((-2.4, 2, 1.9), (2.6, -1.6, 1.5), (-.6, -3.8, 1.1), (3, 3.4, 1)): s.ball(mo + V3(2.9, y, h), r, '#a8d4f4', 'glow', 10, (.3, 1, 1))
    for y in (-1, 1): s.ball(M(12.4, y * 3.2, hz - .3), 1.55 + g, MOON, 'eye', 10); rune(s, [M(13.4, y * 12.6, 32), M(13.8, y * 15.4, 28), M(13.4, y * 12.6, 24), M(13, y * 15.4, 20)], .55); rune(s, [M(10, y * 24, 39), M(11.2, y * 22, 35), M(10.8, y * 25, 32)], .5)
    m = Clay(.4, .3); m.ball(M(4, 0, hz + 13), (2, 10, 10), '#ffe48a', mat='gold'); m.ball(M(4.4, 0, hz + 17.4), (3.4, 9, 9), '#ffe48a', mat='gold', cut=True, k=.1); s.clay(m); s.ball(M(5.6, 0, hz + 9), 2.1, MOON, 'gem', 10) # 三日月の冠
    moss(s, k, 90, lambda v, n: (n[:, 2] > .75) * (v[:, 2] > 40) * (fbm3(v * .14, 3) > .45), ('#2c4a5c', '#3f7a74', '#74b490'), 2.8, 1.3); vine(s, [M(6, -26, 42), M(10, -30, 36), M(8, -32, 28), M(9, -31, 21)], [.9, .8, .6, .3], '#3f7a74', '#7cc49c', 9, 3, 1.3)
    s.mark('head', M(8, 0, hz)); s.mark('mouth', M(16, 0, 25))
