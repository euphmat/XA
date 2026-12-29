# 地下21〜25階　樹心の聖域の敵
import math
import numpy as np
from kit3 import *
from clay import Clay
from foe import foe
from parts import *
GOLD = '#e0ac44'

def c_at(X, z, ry, q): a = math.radians(ry); return V3(X + q[0] * math.cos(a) + q[2] * math.sin(a), q[1], z - q[0] * math.sin(a) + q[2] * math.cos(a))
def same(q, h): return (np.abs(q - np.array(rgb(h))).sum(1) < .05)[:, None]

@foe(66, foot=6, turn=-38, tilt=9)
def knight(s, p):
    """白亜の守人。若葉の外套と白枝の槍を持つ、鹿角の兜の騎士"""
    B = p.b * .5; X = -2 - p.wind * 3 + p.hit * 4 - p.hurt * 3; wh, sh, dk, gn = '#f0ecdc', '#b8b8b4', '#6c7078', '#3f9a5c'; z = 19 + B - p.wind * 1.2; ln = p.hit * 9 - p.wind * 6 - p.hurt * 6; M = lambda *q: c_at(X, z, ln, q); c = Clay(.34, .7)
    f = p.wave(.1) * 1.2; cp = [(-7.6, 0), (7.6, 0), (9.6 + f * .3, -14), (11 + f, -28), (6, -29.4), (3, -27.4), (-1, -29.6), (-5, -27.6), (-10.6 + f, -28.4), (-9.4, -14)] # 外套
    panel(s, cp, lambda u, v: np.stack([X - 4.6 + math.sin(math.radians(ln)) * 13 - .16 * -v * (1 + p.hit * .8) + .7 * np.sin(u * .9 + v * .05 + f * .4) * (-v / 28), u * 1.0, z + 13.4 + v * (1 - .1 * p.hit)], -1), paintby(gn, (lambda u, v: np.sin(u * .9) < -.35, '#2c7048'), (lambda u, v: v < -24.6 - np.sin(u * 1.4) * .4, GOLD)), 'skin', res=.4)
    for y in (-1, 1):
        fx = X + (5 + p.hit * 4 if y < 0 else -5 - p.hit * 3); c.limb([(X, y * 3.6, z), (fx * .6 + X * .4 + .8, y * 5, 10.4), (fx, y * 5.2, 3)], [3.3, 2.4, 2], dk, mat='steel'); c.limb([(fx * .5 + X * .5 + .8, y * 5, 9.6), (fx + .3, y * 5.2, 3)], [2.7, 2.4], wh, mat='steel', group=1 + (y > 0)); c.ball((fx * .6 + X * .4 + 2, y * 5, 10.8), (2, 2.2, 2.3), GOLD, mat='gold', group=3); c.ball((fx + 1.8, y * 5.2, 1.7), (4.2, 2.6, 1.9), wh, mat='steel', group=1 + (y > 0))
    c.push((X, 0, z), ry=ln); c.ball((.2, 0, 8.4), (5.4, 6.8, 6.6), wh, mat='steel', group=4); c.ball((-.2, 0, 1.4), (4.6, 5.6, 4), wh, mat='steel', group=4, k=1); c.ring((0, 0, 3), 4.9, .9, GOLD, mat='gold', group=5); c.ball((5.4, 0, 9.4), (1.2, 1.7, 1.7), '#5ff0a0', mat='gem', group=6)
    for y in (-1, 1): c.ball((-.4, y * 8.4, 12.4), (4.4, 4, 3.8), wh, mat='steel', group=7 + (y > 0)); c.ring((-.4, y * 8.8, 10.4), 3.4, .65, GOLD, mat='gold', group=5); c.box((1.6 + p.hit * 1, y * 3.4, -2.6), (3.4, 3, 3.6), wh, r=1, rx=y * -10, mat='steel', group=9 + (y > 0))
    hz = 19.4; c.ball((1, 0, hz), (4.9, 4.8, 5.4), wh, mat='steel', group=11); c.rod((4.4, 0, hz + 1), (5, 0, hz - 4.6), 1.9, .9, wh, mat='steel', group=11, k=.8); c.box((5.6, 0, hz + .5), (1.7, 4, .75), '#1c2230', r=.3, cut=True, group=11, k=.15); c.box((5, 0, hz + 3), (1.6, .8, 3.4), GOLD, r=.5, mat='gold', group=12); c.pop(); k = s.clay(c)
    br = ['#8a6a4a', '#d8c49c', '#f4ecd0']; g = ('#2c7048', '#58b05c', '#a8dc6c')
    for y in (-1, 1): # 兜の角
        A = lambda *q: M(q[0], y * q[1], hz + q[2]); s.tube([A(0, 3.8, 2.6), A(-2.6, 7.4, 6), A(-2, 9.4, 11.4)], [1.3, 1.05, .3], br, 'horn', 7, 4); s.tube([A(-2.2, 6.8, 5.4), A(1.6, 9, 8), A(3.2, 9.4, 11)], [.9, .7, .2], br, 'horn', 6, 3); s.cards(np.array([A(-2, 9.4, 11), A(3.2, 9.4, 10.6), A(-2.6, 7.6, 6.4)]), np.array([(.2, -1, .4)] * 3), np.array([(-.4, y * .4, 1), (.6, y * .4, 1), (-1, y * .3, .5)]), 4, 1.5, '#8cd060')
        s.ball(M(5.4, y * 2, hz + .5), .85, '#8cffb0', 'eye', 8)
    e = p.hit * 9 - p.wind * 7; h0 = M(-1.6 + e, -12.4, 6 + p.wind * 3); a = Clay(.34, .6); a.limb([M(-.4, -9, 11), M(-2.4 + e * .5, -12, 5.6), h0], [2.5, 2.2, 2], dk, mat='steel'); a.limb([M(-1.4 + e * .6, -12, 5.6), h0], [2.5, 2.3], wh, mat='steel', group=1); a.ball(h0, (2.3, 2.1, 2.3), dk, mat='steel', group=2); h1 = M(5.4, 9.4, 5 + B); a.limb([M(-.4, 9, 11), M(-.6, 12, 5.6), h1], [2.5, 2.3, 2.2], wh, mat='steel', group=3); s.clay(a)
    q = min(1, p.wind + p.hit); d = unit(V3(-.10 + q * 1.3, -.12, 1 - q * .98)); t0, t1 = h0 - d * (15 + p.wind * 4 - p.hit * 6), h0 + d * (18 - p.wind * 4 + p.hit * 3); s.tube([t0, t1], [.85, .85], '#f4ecd0', 'bone', 8, 2); w = unit(np.cross(d, (0, 1, 0)))
    s.slab([t1 + w * 2.4, t1 + d * 9, t1 - w * 2.4, t1 - d * 2], 1, '#9af0b8', 'gem', n=(0, -1, 0)); s.tube([t1 - d * 2 + w * 3.6 + d * 2, t1 - d * 2.4, t1 - d * 2 - w * 3.6 + d * 2], [.2, .95, .2], GOLD, 'gold', 7, 4); s.cards(np.array([t1 - d * 3.4] * 2), np.array([(0, -1, .2)] * 2), np.array([w * 1 - d * .4, -w - d * .4]), 5, 1.6, '#8cd060')
    s.mark('head', M(2, 0, hz))

@foe(62, foot=7, turn=-32, tilt=13)
def lizard(s, p):
    """晶蜥蜴。背に青い水晶の群れを生やした、薄紅色の蜥蜴"""
    B = p.b * .4; X = -1 - p.wind * 3 + p.hit * 4 - p.hurt * 3; z = 11.4 + B - p.wind * 1.4; md, dk, bl, lt = '#a87890', '#5c4468', '#f0dcd0', '#d8a8b0'; c = Clay(.36, 1.6)
    c.ball((X - 3, 0, z), (12, 7.4, 6.6), md); c.ball((X - 2, 0, z - 2.6), (11, 6.4, 4.8), bl, k=.6); hd = V3(X + 14 + p.hit * 1.6, 0, z + 4 + p.hit * 1.4 + B * .6 - p.wind * 1); c.rod((X + 5, 0, z + .4), hd, 6, 4.8, md); c.ball(hd, (5.4, 5.4, 4.4), md)
    j = math.radians(5 + p.hit * 24 + p.hurt * 8); c.rod(hd + (2, 0, .3), hd + (8.6, 0, -.2 + p.hit * 1), 3.6, 2.2, md, k=1); J = hd + V3(1, 0, -2.4); c.rod(J, J + V3(math.cos(j), 0, -math.sin(j)) * 7.8, 2.8, 1.6, bl, k=.4); c.rod(J + (0, 0, .9), J + V3(math.cos(j), 0, -math.sin(j)) * 7 + (0, 0, .9), 1.6, 1, '#c84c70', k=.1)
    w = p.wave(.1) * 2; c.limb([(X - 12, 0, z), (X - 18, w * .3, z - 3.4), (X - 23, w, z - 4), (X - 25, w * 1.6, z + 2)], [5, 3.6, 2.4, .5], md)
    for y in (-1, 1):
        for x, a in ((X + 5.6, 1), (X - 9, -1)): st = p.hit * 3 * (a > 0) * (y < 0); f = V3(x + 3.4 + st, y * 11.4, 1.3); c.limb([(x, y * 5.4, z - 1), (x + a * .6 - .6, y * 10.6, z + .4), f], [3.8, 2.7, 1.9], [md, dk]); [c.rod(f, f + (3.4 - abs(t), t * 2.2, -.5), 1, .5, dk, k=.3) for t in (-1, 0, 1)]
    def skin(v, n, q): r = shade(v, z - 6, z + 8, (dk, md, md, lt), .14, .25, 6); r = np.where(((noise3(v * .5, 2) > .66) & (n[:, 2] > -.1))[:, None], np.array(rgb('#7c5478')), r); return np.where(same(q, md), r, q)
    s.clay(c, tint=skin); R = np.random.RandomState(5); cr = ('#4c8ce8', '#6cb8f8', '#a8e4ff', '#8c7cf0')
    for i in range(26): # 水晶の群れ
        x = R.uniform(-13, 7); y = R.uniform(-5, 4); m = 1 - ((x + 2) / 13) ** 2; h = 5 + 11 * max(0, m) * R.uniform(.6, 1.1) * (1 - abs(y) / 9); s.gem((X + x, y, z + 5.4 * math.sqrt(max(.1, m)) - 1.4), .8 + h * .125, h, cr[i % 4], (x * .045 - .12, y * .11, 1), 6)
    for x, y, h in ((11, -3, 4.4), (12, 3, 4.4), (-19, 0, 5), (-15, -2, 6)): s.gem((X + x, y, z + 6 if x > 0 else z - 1), 1.2, h, '#6cb8f8', (-.5, y * .06, 1), 6)
    for y in (-1, 1): eye(s, hd + (3, y * 4.3, 1.8), 1.7, '#9af4ff', '#2a1c44', side=y, size=.42)
    spikes(s, [hd + (x, y * 2.5, -1.4 + p.hit * .6) for x in (5, 7.2, 9) for y in (-1, 1)], (0, 0, -1), 1.7, .55, '#fff4ec')
    if p.wind: s.ball(hd + (9.6, 0, -1.6), 2.2, '#c8f4ff', 'glow', 10)
    s.mark('head', hd + (2, 0, 0)); s.mark('mouth', hd + (10, 0, -1))

@foe(76, foot=5, turn=-34, tilt=9, cx=-2)
def serpent(s, p):
    """翼蛇。翠の鱗と、紅と金の羽根の翼を持つ、空を泳ぐ蛇"""
    X = -2 - p.wind * 4 + p.hit * 5 - p.hurt * 4; z = 30 + p.b * 1.6; tq, dt, bl, rd = '#22a08c', '#12606c', '#f4dc98', '#e0484c'; c = Clay(.38, .9); w = lambda a: math.sin(2 * math.pi * (p.t + a)) * 1.4
    hd = V3(X + 15 + p.hit * 5 - p.wind * 3, -1, z + 13 - p.hit * 4 + p.wind * 2); pts = [hd - (2, 0, .6), (X + 7, 0, z + 11 + w(.1) * .4), (X + 3, 1, z + 3), (X + 9, 0, z - 5 + w(.2) * .4), (X + 5, -2, z - 13), (X - 6, 1, z - 14 + w(.3)), (X - 13, 2, z - 8 + w(.45)), (X - 21, 0, z - 11 + w(.6)), (X - 25, -1, z - 17 + w(.7))]
    Q = c.limb(pts, [3.8, 4.3, 5, 5.1, 4.8, 4.2, 3.3, 2.2, .7], tq, sub=5); c.limb([np.asarray(q, float) + V3(1.7, 0, -1.7) * (1 if i < 5 else .55) for i, q in enumerate(pts[:8])], [2.7, 3.5, 4.2, 4.3, 4, 3.4, 2.7, 1.5], bl, sub=5, k=.3)
    c.ball(hd, (4.9, 4.5, 3.9), tq, k=1); up = p.hit * 14 + p.wind * 3; c.rod(hd + (2, 0, .4), hd + (9.6, 0, -.6 + p.hit * 1.4), 3.1, 1.9, tq, k=1); j = math.radians(10 + p.hit * 30); J = hd + V3(.8, 0, -2); c.rod(J, J + V3(math.cos(j), 0, -math.sin(j)) * 8.4, 2.3, 1.2, bl, k=.3); c.rod(J + (.6, 0, .9), J + V3(math.cos(j), 0, -math.sin(j)) * 7.6 + (0, 0, .9), 1.3, .8, '#b03050', k=.1)
    def skin(v, n, q): b = np.abs((v[:, 0] * .8 + v[:, 2]) % 6.4 - 3.2) < .7; r = np.where((b & (n[:, 2] > -.35))[:, None], np.array(rgb('#f0b43c')), np.where((np.abs((v[:, 0] - v[:, 2] * .8) % 2.6 - 1.3) < .3)[:, None], np.array(rgb(dt)), q)); g = np.abs((v[:, 2] + v[:, 0] * .2) % 2.4 - 1.2) < .3; return np.where(same(q, tq), r, np.where(same(q, bl) & g[:, None], q * .84, q))
    k = s.clay(c, tint=skin); f = p.wave(.1) * .5 + p.wind * .7 - p.hit * .4
    for y in (-1, 1): # 羽根の翼
        a = math.radians(38 + f * 26); o = V3(X + 2.4, y * 3.6, z + 5); U = V3(-.52, y * math.cos(a) * .8, math.sin(a)); poly = [(0, 3), (6, 6.4), (14, 8.6), (21, 7.8)] + [(26.4, 5), (24.4, 2.2), (25.6, -1.6), (21.6, -2.6), (22, -7), (17.4, -6.8), (16.6, -11.4), (12, -9.8), (10, -13.4), (6.6, -10.4), (3.6, -11.6), (0, -7)]
        rib = lambda u, v: (np.abs((u + v * .2) % 4 - 2) < .3) & (v < 2); panel(s, poly, plane(o, U, (-.10, 0, 1), lambda u, v: .012 * u * u), paintby('#2c8cc8', (lambda u, v: v < -6.6 + np.abs(u % 4 - 2) * .6, '#2a4c9c'), (rib, '#1f3f80'), (lambda u, v: v > -2.6 + np.abs(u % 4 - 2) * .8, '#f0b43c'), (lambda u, v: v > 1.6 + np.abs(u % 3.4 - 1.7) * .9, rd), (lambda u, v: v > 5.2 + np.abs(u % 3 - 1.5) * .7, '#ffd8a0')), 'skin', res=.38, sub=2)
        eye(s, hd + (3.2, y * 3.4, 1.9), 1.55, '#ffe04a', side=y); s.tube([hd + (-1, y * 2.8, 3), hd + (-4.4, y * 4, 6.4), hd + (-8.4, y * 4.2, 7.4)], [1.3, .95, .2], GOLD, 'horn', 7, 4)
    A = np.linspace(-1.1, 1.25, 9); s.cards(np.tile(hd + (-2.4, 0, .6), (9, 1)), np.tile((.7, -.5, .3), (9, 1)), np.stack([-.75 - 0 * A, np.sin(A) * .9, np.cos(A)], 1), 10.5, 2.3, np.array([rgb(q) for q in (rd, '#f0b43c', rd, '#2c8cc8', rd, '#f0b43c', rd, '#2c8cc8', rd)]), 'skin', shape='feather')
    e = np.asarray(pts[-1], float); s.cards(np.tile(e + (1, 0, 1), (4, 1)), np.tile((.2, -1, .2), (4, 1)), np.array([(-1, 0, -.2), (-.8, 0, -.9), (-1, 0, .5), (-.3, 0, -1.2)]), 7, 1.8, np.array([rgb(q) for q in (rd, '#f0b43c', '#2c8cc8', rd)]), 'skin', shape='feather')
    spikes(s, [hd + (x, y * 1.9, -.9 + p.hit * .9) for x in (7.6, 5.4) for y in (-1, 1)], (0, 0, -1), 2.8 , .65, '#fff8e8')
    if not p.hurt: s.tube([hd + (8, 0, -2 - p.hit * 1.4), hd + (12, 0, -2.4 - p.hit * 1.4), hd + (14, 1.2, -1.6 - p.hit)], [.5, .45, .15], '#ff5a78', 'slime', 5, 3)
    s.mark('head', hd + (2, 0, 0)); s.mark('mouth', hd + (10, 0, -1))

@foe(108, foot=6, turn=-32)
def lion(s, p):
    """翠角の獅子。翡翠色の角と、若葉のたてがみを持つ白獅子"""
    B = p.b * .6; X = -6 - p.wind * 6 + p.hit * 7 - p.hurt * 4; md, dk, lt, jd = '#dcc49c', '#96705c', '#fbf0d4', '#38b088'; low = p.wind * 6; z = 32 + B - p.hit * 1; sz = z + 3 - low + p.hit * 3; c = Clay(.48, 2.4)
    c.ball((X + 11, 0, sz), (12, 9.8, 12), md); c.ball((X - 4, 0, z + 1), (15, 8.4, 9.6), md); c.ball((X - 18, 0, z + .6), (10.6, 9.4, 11), md); hd = V3(X + 26 + p.hit * 3, 0, sz + 14 + B * .4 - low * .5); c.rod((X + 14, 0, sz + 4), hd, 10, 8, md); c.ball(hd, (8.6, 8.4, 8.6), md)
    j = math.radians(12 + p.hit * 30 + p.hurt * 10); c.box(hd + (7.6, 0, -1.4), (4.6, 4.6, 3.4), lt, r=2.6, k=1.6); c.ball(hd + (12.2, 0, .8), (1.5, 2.2, 1.4), '#7a3c44', k=.4); J = hd + V3(3, 0, -4.6); D = V3(math.cos(j), 0, -math.sin(j)); c.rod(J, J + D * 6.6, 3.4, 2.6, lt, k=.6); c.rod(J + (.4, 0, 1.4), J + D * 6.4 + (0, 0, 1.2), 2.2, 1.6, '#b03c50', k=.1)
    for y in (-1, 1):
        c.ball(hd + (-1, y * 7.4, 6.6), (2.2, 2.8, 3.2), md, k=.8); st = p.hit * 9 * (1 if y < 0 else .3); lf = p.hit * 6 * (y < 0)
        f = X + 13 + y * 2; c.limb([(f, y * 7, sz - 4), (f - 1.4 + st * .4, y * 9, sz - 16 + low * .6), (f + st, y * 9.4, 5 + lf)], [7.4, 5, 4.2], [md, md]); c.ball((f + 2.4 + st, y * 9.4, 3 + lf), (6, 4.8, 3.4), lt, k=.6); spikes(s, [(f + 7.4 + st, y * 9.4 + t * 2.4, 2 + lf) for t in (-1, 0, 1)], (1, 0, -.5), 2.6, .9, jd, 'gem')
        r = X - 19 - y * 2; c.limb([(r, y * 7, z - 2), (r + 5, y * 9.4, z - 13), (r - 4.6, y * 9.6, 12), (r - 2, y * 9.6, 4)], [9.4, 6.4, 3.4, 3.4], md); c.ball((r + 1, y * 9.6, 3), (6, 4.6, 3.2), lt, k=.6)
        c.ring((f - .6 + st * .9, y * 9.3, 9.6 + lf), 4.6, 1.3, GOLD, mat='gold', group=1); c.ring((r - 3.4, y * 9.6, 9), 3.8, 1.2, GOLD, mat='gold', group=1)
    w = p.wave(.1) * 3; T = c.limb([(X - 27, 0, z + 4), (X - 34, w * .4, z + 8), (X - 37, w, z + 18), (X - 33, w * 1.4, z + 29)], [3, 2.4, 2, 1.7], md)
    k = s.clay(c, tint=lambda v, n, q: np.where(same(q, md), shade(v, 6, 60, ('#a88468', '#c8a884', '#e4d0a8', '#f4e6c4'), .08, .16), q)); g = ('#14584c', '#1f8468', '#44bc84', '#a4ecac')
    fur(s, k, 70, lambda v, n: (v[:, 0] < X + 4) * (v[:, 2] > 18) * (np.abs(n[:, 1]) > .3), (-1, 0, -.5), 5, 1.6, lift=.15)
    R = s.R # 若葉のたてがみ。頭を囲む輪に、大きな葉を外向きに並べる
    for ring, (rr, dx, L, n, q) in enumerate(((13, -9, 15, 26, (0, 1)), (11.4, -6, 13, 24, (1, 2)), (9.6, -3, 10.4, 22, (2, 2)), (8.6, -.4, 7.4, 18, (3, 2)))):
        A = np.arange(n) / n * 2 * math.pi + ring * .3; P = np.stack([0 * A + hd[0] + dx, np.cos(A) * rr * .82, hd[2] - 1 + np.sin(A) * rr * .92 - (ring < 2) * 2], 1); U = np.stack([-.75 + .1 * ring + 0 * A, np.cos(A), np.sin(A) - .30 + .10 * np.sin(A * 3 + 2 * math.pi * p.t)], 1); s.cards(P, np.stack([.8 + 0 * A, np.cos(A) * .5, np.sin(A) * .5 + .3], 1), U, L * R.uniform(.85, 1.15, n), L * .24, np.array([rgb(g[q[i % 2]]) for i in range(n)]), droop=.16)
    s.cards(np.array([(X + 15 + (i % 3) * 3, (i % 5 - 2) * 3.4, sz - 3 - (i // 5) * 4) for i in range(12)]), np.tile((1, 0, .2), (12, 1)), np.tile((.1, 0, -1), (12, 1)), 9, 2.6, np.array([rgb(g[1 + i % 2]) for i in range(12)])); s.clump(T[-1] + V3(0, 0, 2.6), (5, 4, 6), 30, 5.4, g, droop=.1)
    jc = ['#0f5c50', '#2ca47c', '#7ce8b4', '#e0fff0']
    for y in (-1, 1): # 角
        A = lambda *q: hd + V3(q[0], y * q[1], q[2]); Q = s.tube([A(1, 4.6, 6.6), A(-4, 9, 13), A(-6, 13.4, 21), A(0, 14.4, 29), A(7, 12.4, 33)], [2.9, 2.6, 2.1, 1.3, .2], jc, 'gem', 9, 6); [s.tube([Q[i], Q[i] + V3(-1.4, y * 1.6, 3.4), Q[i] + V3(-1, y * 2.2, 7)], [1.5, 1.05, .15], jc[1:], 'gem', 7, 3) for i in (8, 13)]
        eye(s, hd + (5.4, y * 5.2, 2.6), 1.7, '#8cffc0', '#143c38', side=y); s.tube([hd + (3, y * 5.8, 5.4), hd + (8.4, y * 3.4, 4)], [1.4, .8], dk, 'fur', 6, 2); spikes(s, [hd + (x, y * 2.8, -3.6) for x in (9.8, 6.8)], (.1, 0, -1), 4, 1.05, '#fff8e8'); spikes(s, [J + D * q + V3(0, y * 2.2, 1.6) for q in (6.4, 4)], (.1, 0, 1), 2.8, .8, '#fff8e8')
    s.gem(hd + (6.6, 0, 6), 1.9, 5.4, '#ffe06a', (.5, 0, 1), 6); s.mark('head', hd); s.mark('mouth', hd + (12, 0, -4))

def inside(poly, u, v):
    """点が輪郭の内側にあるか"""
    P = np.array(poly, float); r = np.zeros(np.shape(u), bool)
    for (x0, y0), (x1, y1) in zip(P, np.roll(P, -1, 0)):
        if y0 != y1: r ^= ((y0 > v) != (y1 > v)) & (u < (x1 - x0) * (v - y0) / (y1 - y0) + x0)
    return r
def leafwing(s, o, poly, tips, d, spread, cols, n, L, sc=1., wood=('#5a3f38', '#96704e')):
    """枝の骨組みに黄金の葉を茂らせた翼。poly と tips は画面から見た座標、d は手前への位置"""
    o = np.asarray(o, float); a = math.radians(spread); rot = lambda u, v: (u * math.cos(a) - v * math.sin(a), u * math.sin(a) + v * math.cos(a)); at = lambda u, v, e=0.: o + scr(s, *rot(u * sc, v * sc), d + e); R = s.R; P = np.array(poly, float); lo, hi = P.min(0), P.max(0); T = np.array(tips, float); far = np.hypot(T[:, 0], T[:, 1]).max()
    U, V = R.uniform(lo[0], hi[0], n * 5), R.uniform(lo[1], hi[1], n * 5); k = np.nonzero(inside(poly, U, V))[0][:n]; U, V = U[k], V[k]; r = np.hypot(U, V) / far; i = np.argsort(-r); U, V, r = U[i], V[i], r[i]; q = np.array([at(x, y, -3 * z) for x, y, z in zip(U, V, r)]); D = np.array([scr(s, *rot(x * .8 + e, y - 9), 0) for x, y, e in zip(U, V, R.uniform(-9, 9, len(U)))]); N = np.array([scr(s, R.uniform(-.8, .8), R.uniform(-.3, .9), 1) for _ in U]); c = np.array([rgb(x) for x in cols]); j = np.clip((r + R.uniform(-.16, .16, len(r))) * len(cols), 0, len(cols) - 1).astype(int); s.cards(q, N, D, L * sc, L * .36 * sc, c[j], droop=.12)
    for x, y in tips: s.tube([at(0, 0, 2), at(x * .4, y * .52, 2), at(x * .75, y * .84, 1), at(x, y, 0)], [2.6 * sc, 1.9 * sc, 1.2 * sc, .3], list(wood), 'wood', 8, 4)

@foe(162, foot=11, turn=-34, tilt=10, cx=-1, colors=64)
def dragon(s, p):
    """樹心の古竜。黄金の葉の翼、枝の角、琥珀の心臓を持つ、樹海の古竜"""
    B = p.b * .9; X = -7 - p.wind * 6 + p.hit * 8 - p.hurt * 5; up = p.wind * 6 - p.hit * 4; md, dk, lt, am = '#8a6450', '#4c3438', '#c49c70', '#ffa628'; c = Clay(.62, 3.4); ch = V3(X + 14, 0, 46 + B + up); hp = V3(X - 22, 0, 33 + B * .5)
    c.ball(ch, (18, 16, 19), md); c.ball((X - 4, 0, 39 + B + up * .5), (21, 14.6, 15), md); c.ball(hp, (18, 16.6, 17.6), md); c.ball(ch + (6, 0, -4), (13.6, 11, 15), lt, k=1.6)
    hd = V3(X + 38 + p.hit * 10 - p.wind * 6, 0, 92 + B * 1.3 - p.hit * 16 + p.wind * 7 - p.hurt * 5); N_ = c.limb([ch + (2, 0, 8), ch + (13, 0, 22), (hd + ch) * .5 + (8 - p.hit * 6, 0, 13), hd - (3, 0, 1)], [14, 10.6, 8.4, 8], md, sub=6)
    u = math.radians(-6 - p.hit * 4 + p.wind * 16); H = lambda x, y, h: hd + V3(x * math.cos(u) - h * math.sin(u), y, x * math.sin(u) + h * math.cos(u)); jo = math.radians(20 + p.hit * 18 + p.wind * 8 + p.hurt * 8 + p.b * 2); J = lambda x, y, h: H(3 + x * math.cos(jo) + h * math.sin(jo), y, -5.4 - x * math.sin(jo) + h * math.cos(jo)); ry = -math.degrees(u)
    c.ball(hd, (9.6, 8.4, 8), md, ry=ry); c.box(H(13.4, 0, .4), (10.6, 5.6, 4), md, r=2.8, ry=ry, k=2); c.ball(H(22, 0, 2.4), (4, 5, 3.4), md, k=1.2); c.box(J(9.4, 0, -.4), (10.4, 4.6, 2), lt, r=1.6, ry=ry + math.degrees(jo), k=1.4); c.box(J(9.8, 0, 1.7), (9, 3.2, .7), '#b83a48', r=.5, ry=ry + math.degrees(jo), k=.2)
    for y in (-1, 1):
        c.rod(H(2, y * 6.4, 5.6), H(11, y * 5, 4.6), 2.9, 1.7, dk, k=1); c.ball(H(24, y * 2.4, 4.6), (1.2, 1.1, .9), '#2a1c24', k=.3)
        st = p.hit * 9 * (y < 0); lf = (p.hit * 3 + p.wind * 12) * (y < 0); f = V3(X + 23 + st, y * 19, 4.6 + lf); c.limb([ch + (-1, y * 11, -4), (X + 11 + st * .4, y * 19, 26 + lf * .6), f], [11.6, 8, 5.6], [md, md, dk]); c.ball(f + (2.4, 0, -1), (8, 6.6, 4.4), dk)
        g = V3(X - 13, y * 22, 4); c.limb([hp + (2, y * 10, 0), (X - 8, y * 21, 21), (X - 22, y * 22, 11), g], [15.4, 11, 6.4, 5.4], [md, md, dk]); c.ball(g + (3, 0, -.6), (8.4, 6.6, 4.4), dk)
    w = p.wave(.1) * 2; TL = [(X - 34, 0, 30), (X - 50, -4, 19), (X - 57, -14, 10), (X - 49, -29, 6.4), (X - 33, -38 + w * .4, 6 + w * .2), (X - 18, -42 + w, 11 + w)]; TQ = c.limb(TL, [13, 9.6, 7.2, 5.4, 3.8, 1.2], md, sub=5)
    def bark(v, n, q):
        r = shade(v, 0, 104, ('#5a3e40', '#6e4c44', '#8a6450', '#a67e5c'), .10, .10); a = np.sin(v[:, 2] * .55 + np.sin(v[:, 0] * .22) * 2.6 + noise3(v * .14, 3) * 7); r = np.where((a < -.66)[:, None], r * .68, r); b = np.abs((v[:, 2] - v[:, 0] * .5) % 5.4 - 2.7) < .5; return np.where(same(q, md), r, np.where(same(q, lt) & b[:, None], q * .78, q))
    k = s.clay(c, tint=bark); g = ('#234c30', '#3f7a38', '#78ac44', '#c0dc6c'); gold = ('#8a4a1c', '#c47a20', '#eaa828', '#ffd450', '#fff2a0')
    # 翼
    near = [(0, -4), (-8, 20), (-20, 42), (-36, 56), (-50, 58), (-58, 46), (-57, 32), (-60, 18), (-50, 8), (-42, 9), (-34, -2), (-18, -4)]; tn = [(-49, 57), (-57, 40), (-58, 20), (-38, 2)]; sp = -p.wave(.05) * 3 - p.wind * 13 + p.hit * 11
    leafwing(s, ch + (-12, -9, 12), near, tn, 3, sp, gold, 190, 9.6)
    farw = [(0, 0), (4, 24), (14, 42), (28, 52), (42, 50), (50, 38), (46, 24), (34, 14), (18, 4)]; leafwing(s, ch + (-8, 12, 12), farw, [(41, 49), (49, 36), (44, 22)], -26, -sp, gold[:4], 110, 9)
    moss(s, k, 420, lambda v, n: (n[:, 2] > .35) * (v[:, 2] > 26) * (v[:, 0] < hd[0] - 2) * (fbm3(v * .1, 3) > .40), g, 4.2, 1.9); moss(s, k, 40, lambda v, n: (v[:, 0] < X - 34) * (n[:, 2] > .4), g, 3.6, 1.6)
    for j, (x, y, L) in enumerate(((-14, -15.4, 13), (-4, -14.6, 17), (4, -15, 12))): f = p.wave(j * .2) * 1.2; vine(s, [(X + x, y, 46 + B), (X + x + f * .4, y - 2, 40 - L * .3), (X + x + f, y - 1, 42 - L)], [1.2, 1, .4], '#3f7a38', '#8cc04c', 8, 4, 1.7, j)
    for x, y, h, q in ((-24, -10, 48.6, '#fff4d0'), (-12, -9, 52, '#ffc8dc'), (0, -8.6, 55, '#fff4d0'), (-32, -8, 43, '#ffc8dc')): blossom(s, (X + x, y, h + B * .6), 3.2, (0, -.8, .8), q)
    # 背の琥珀の結晶
    top = [(X - 30, 47), (X - 22, 51), (X - 14, 52), (X - 6, 54)]; [s.gem((x, 0, h - 3 + B), 2.4, 10 + i % 2 * 4, '#ffb838', (-.45, -.1, 1), 6) for i, (x, h) in enumerate(top)]; Nk = np.array(N_); [s.gem(Nk[i] + V3(-7.4 + (i > 9) * 1.6, 0, 3.4), 2, 8 + i % 2 * 2, '#ffcf58', (-1, 0, .55), 6) for i in range(5, len(Nk) - 2, 3)]; TQ = np.array(TQ); [s.gem(TQ[i] + V3(0, 0, 4 - i * .1), 1.7, 6.4 - i * .16, '#ffb838', (-.2, -.2, 1), 6) for i in range(5, 24, 4)]
    # 琥珀の心臓
    pu = 1 + .06 * p.b + p.wind * .18; o = ch + scr(s, 6.4, -4, 0); f_ = lambda x, z, d: o + scr(s, x, z, d); s.ball(f_(0, 0, 14.4), 7.4 * pu, am, 'glow', 20, (1, 1, 1.12)); s.ball(f_(-.6, 1.4, 19.6), 4.7 * pu, '#ffd04a', 'glow', 14); s.ball(f_(-1, 2.6, 23.6), 2.1 * pu, '#fff6cc', 'glow', 10)
    for a0, a1 in ((-160, -20), (165, 45), (-100, 80)): # 心臓を抱える根
        s.tube([f_(math.cos(math.radians(a)) * (10.4 if i % 4 else 12.4), math.sin(math.radians(a)) * 11.4, 16.6 if i in (0, 4) else 19) for i, a in enumerate(np.linspace(a0, a1, 5))] if abs(a0) != 100 else [f_(-10.6, -5, 16), f_(-7.4, -7.4, 20), f_(-1, -9, 20), f_(6, -7.4, 19), f_(10, -3, 16)], [2, 1.8, 1.5, 1.3, .6], ['#6e4c44', '#a67e5c'], 'wood', 8, 4)
    for q in ([(-15, 10), (-12, 5), (-14, 0)], [(12, 11), (10.4, 15), (13, 19)], [(-16, 17), (-13, 13)]): s.tube([f_(x, z, 15.6 - abs(x) * .12) for x, z in q], [.6] * len(q), '#ffc04a', 'glow', 6, 2)
    # 頭
    br = ['#6e4c44', '#a87c58', '#dcc090']
    for y in (-1, 1):
        A = lambda *q: H(q[0], y * q[1], q[2]); Q = s.tube([A(-2, 5, 5), A(-10, 9, 13), A(-15, 13, 24), A(-10, 17, 35)], [3.2, 2.7, 1.9, .5], br, 'horn', 9, 6)
        for i, e1, e2 in ((5, (2, 2, 7), (7, 3, 13)), (9, (-7, 2, 3), (-13, 3, 8)), (13, (5, 1, 5), (11, 1, 9))): e = Q[i] + V3(e2[0], y * e2[1], e2[2]); s.tube([Q[i], Q[i] + V3(e1[0], y * e1[1], e1[2]), e], [1.9, 1.4, .4], br, 'horn', 7, 4); s.clump(e + V3(p.wave(.3) * .6, 0, 0), (4.4, 3.4, 3.2), 16, 5, g, droop=.15)
        s.clump(Q[-1], (4.4, 3.6, 3.6), 18, 5, g, droop=.15); eye(s, H(6.4, y * 7, 3.2), 2.2, '#ffe86a', '#3a1c14', side=y, size=.36); s.tube([H(-3, y * 7.4, 0), H(-9, y * 11, 1), H(-15, y * 13, 5)], [2.6, 1.8, .3], br, 'horn', 8, 4)
        x = np.array([8, 11.6, 15, 18.4, 21.6, 24.4]); spikes(s, [H(a, y * (5.2 - a * .04), -3) for a in x], (.12, 0, -1), [3.2, 4, 3.2, 3.8, 5.6, 4], 1.15, '#fff6e0'); spikes(s, [J(a, y * 4, 1.4) for a in (5, 8.4, 11.8, 15, 18)], (0, 0, 1), [2.6, 3, 2.6, 3.4, 4.8], 1, '#fff6e0')
        for t in (-1, 0, 1): f = V3(X + 23 + p.hit * 9 * (y < 0), y * 19, 4.6 + (p.hit * 3 + p.wind * 12) * (y < 0)); spikes(s, [f + (9, t * 4, -2)], (1, 0, -.4), 5.4, 1.7, '#fff0c8'); spikes(s, [(X - 3, y * 22 + t * 4, 2.4)], (1, 0, -.3), 4.4, 1.6, '#fff0c8')
    s.cards(np.array([J(3 + i * 2.2, (i % 3 - 1) * 2.6, -2) for i in range(7)]), np.tile((0, -1, .1), (7, 1)), np.array([(-.3, 0, -1)] * 7), 8.6, 2, np.array([rgb(g[1 + i % 3]) for i in range(7)])); s.clump(TL[-1], (5, 5, 6), 26, 6, gold[1:], droop=.1)
    s.mark('head', hd + (4, 0, 0)); s.mark('mouth', H(22, 0, -5)); s.mark('heart', f_(0, 0, 20)); s.mark('horn', H(-10, -12, 26))
