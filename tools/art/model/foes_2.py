# 地下6〜10階　霧雨の水郷の敵
import math
import numpy as np
from kit3 import *
from clay import Clay
from foe import foe
from parts import *

def lily(s, c, r, col='#5aa84a', up=(0, 0, 1)):
    """切れ込みのある蓮の葉"""
    s.lathe([(0, .3), (r * .5, .05), (r * .92, .3), (r, .7), (r * .9, .1), (0, -.1)], col, 'leaf', c, up, 16)
def lotus(s, c, r, col='#ff9ccc', tip='#ffd8ea'):
    """蓮の花"""
    c = np.asarray(c, float)
    for k, (n, e, q) in enumerate(((7, .55, col), (6, 1.1, tip), (4, 2.4, '#fff4f4'))): A = np.arange(n) / n * 2 * math.pi + k * .4; D = np.stack([np.cos(A), np.sin(A), 0 * A + e], 1); s.cards(np.tile(c, (n, 1)), np.stack([-np.cos(A) * e, -np.sin(A) * e, 0 * A + 1], 1), D, r * (1 - k * .12), r * .42, q, 'leaf')
    s.ball(c + (0, 0, r * .3), r * .26, '#ffd84a', 'eye', 8)

@foe(58, foot=10, turn=-36, tilt=14)
def frog(s, p):
    """水蛙。背に蓮の花を咲かせた、翡翠色の大蛙"""
    B = p.b * .6; X = -2 - p.wind * 3 + p.hit * 3 - p.hurt * 3; z = 13 + B - p.wind * 2.4 + p.hit * 2; md, lt, dk = '#3f9a7a', '#e8ecc0', '#1f5a58'; c = Clay(.38, 2)
    c.ball((X - 3, 0, z), (13, 11.6, 10), md, ry=-14); c.ball((X + 6.4, 0, z + 3.6), (9.4, 10.4, 7.6), md); c.ball((X + 4, 0, z - 4.6 + B), (10.6, 9.6, 7.6 + p.wind * 1.6), lt, k=.6)
    m = p.hit * 3.4; c.box((X + 12, 0, z + 2.4), (6, 9, .5 + m * .55), '#7a2c48', r=.3, cut=True, k=.2)
    for y in (-1, 1):
        c.ball((X + 6.4, y * 6.2, z + 10.4), (3.9, 3.7, 3.9), md, k=1.2)
        c.limb([(X - 8, y * 9, z - 2), (X + 1.4, y * 14.6, z - 1), (X - 7, y * 15, 3)], [6, 5, 2.4], md); c.limb([(X - 7, y * 15, 3), (X - 1, y * 15.4, 1.8), (X + 3, y * 15.6, 1.2)], [2.2, 1.8, 1.6], md) # 後脚
        c.limb([(X + 7, y * 8.6, z - 3), (X + 8, y * 12, 7), (X + 11 + p.hit * 2, y * 11.4, 2)], [3.6, 2.5, 2], md)
        for d in (-1, 0, 1): c.rod((X + 11 + p.hit * 2, y * 11.4, 1.6), (X + 15 + p.hit * 2 - abs(d), y * 11.4 + d * 2.8, 1), 1, 1.15, '#7ad0a0', k=.3); c.rod((X + 2, y * 15.6, 1.4), (X + 6.4 - abs(d), y * 15.6 + d * 2.6, 1), .95, 1.1, '#7ad0a0', k=.3)
    def skin(v, n, q):
        e = np.abs(q - np.array(rgb(md))).sum(1) < .05; w = np.where((n[:, 2] > .1) & (noise3(v * .24, 7) > .62), 1, 0); r = np.array([rgb(md), rgb(dk)])[w]; r = np.where(((n[:, 2] > .55) & (w == 0))[:, None], np.array(rgb('#62bc8a')), r); return np.where(e[:, None], r, q)
    s.clay(c, tint=skin)
    for y in (-1, 1): eye(s, (X + 7.6, y * 7.2, z + 10.9), 2.9, '#ffcf3a', side=y, size=.40, look=(1.2, 0, .1)); s.ball((X + 15, y * 2, z + 5.6), .5, dk, 'dark', 6)
    if p.hit: s.tube([(X + 11, 0, z + 2), (X + 18, 0, z + 2.6), (X + 25, 0, z + 1), (X + 27, 0, z + 2.6)], [2, 1.6, 1.4, 2.2], '#ff7a9a', 'slime', 10, 5)
    lily(s, (X - 6, -1, z + 10.4), 8, up=(-.24, -.16, 1)); lotus(s, (X - 6.4, -1.4, z + 11), 5.4); s.ball((X - 2, -7, z + 10.4), 1, '#d8fbff', 'water', 8)
    s.mark('head', (X + 10, 0, z + 5)); s.mark('mouth', (X + 15, 0, z + 3))

@foe(56, foot=4, turn=-30, tilt=8)
def jelly(s, p):
    """浮き海月。硝子のような傘の中に、灯りを抱く海月"""
    q = p.wave(.0); X = -p.wind * 2 + p.hit * 4 - p.hurt * 3; z = 33 + p.b * 1.6 + p.hit * 1; w = 13 + q * .9 + p.wind * 1.6 - p.hit * 1.2; h = 13.4 - q * .8
    prof = [(w * math.sin(a) * (1 + .05 * math.sin(a * 3)), h * math.cos(a), k) for a, k in zip(np.linspace(0, 1.62, 11), ['#e4f8ff'] * 2 + ['#a4d8ff'] * 3 + ['#7aa8f4'] * 3 + ['#8a7ce8'] * 3)] + [(w * .93, -1.6, '#ff9ce0'), (w * .6, 1.2, '#5a4cb8'), (0, 2, '#5a4cb8')]
    s.lathe(prof, '#a4d8ff', 'glass', (X, 0, z), (.12, 0, 1), 28)
    for i in range(14): a = i / 14 * 2 * math.pi; s.ball((X + math.cos(a) * w * .97, math.sin(a) * w * .97, z - 1), 1.7, '#ffc4f0', 'slime', 8, (1, 1, .8))
    for a, r in ((-1.9, .56), (-1.2, .60), (-.5, .52)): # 傘の中の灯り
        P = V3(X + math.cos(a) * w * r, math.sin(a) * w * .86, z + h * .52); s.ball(P, 2.3, '#fff2a8', 'lamp', 10, (1, .7, 1.1)); s.ball(P + (0, -1, 0), 1.1, '#ffffff', 'lamp', 8)
    for j, (x, L, r) in enumerate(((-6, 18, 1.8), (-2, 21, 2.3), (2.4, 20, 2.1), (6, 17, 1.7))): # 口腕
        t = lambda u: V3(X + x * (1 - u * .3) + math.sin(2 * math.pi * (p.t + u * .8 + j * .2)) * 1.8 * u + p.hit * 7 * u * u, -2 + j % 2 * 2, z - 1 - L * u); s.tube([t(u) for u in np.linspace(0, 1, 6)], [r, r * 1.15, r * .9, r * .8, r * .5, .1], ['#ffd0f4', '#e88ae0', '#a868d8'], 'slime', 8, 4)
    for j in range(7):
        a = -2.9 + j * .45; L = 22 + (j * 7) % 6; t = lambda u: V3(X + math.cos(a) * w * .86 + math.sin(2 * math.pi * (p.t + u * 1.1 + j * .31)) * 2.2 * u + p.hit * 9 * u * u, math.sin(a) * w * .8, z - 1 - L * u); s.tube([t(u) for u in np.linspace(0, 1, 7)], [.75, .7, .62, .55, .5, .45, .2], ['#7a8cf0', '#8ad4ff'], 'slime', 6, 4); s.ball(t(.98), .95, '#aef4ff', 'glow', 8)
    s.mark('head', (X + 5, 0, z + 4)); s.mark('mouth', (X + 4, 0, z - 4))

@foe(62, foot=5, turn=-34, tilt=12, cx=-3)
def dragonfly(s, p):
    """大蜻蛉。硝子の翅と、赤い複眼を持つ蜻蛉"""
    X = 3 - p.wind * 4 + p.hit * 2 - p.hurt * 3; z = 25 + p.b * 1.4 - p.hit * 1; a = p.wind * 14 - p.hit * -16; T = lambda *q: c_rot(X, z, a, q); fl = p.wave(0, 3); og, gd, gr = '#e0782c', '#ffc04a', '#2f7a5c'
    for i, (x, sw) in enumerate(((1.6, .10), (-2.4, -.42))): # 翅
        for y in (-1, 1):
            g = math.radians(46 + fl * 13 * (1 if i else -1) + p.wind * 10); o = T(x, y * 2, 4.2); U = V3(sw, y * math.cos(g), math.sin(g)); poly = [(0, 0), (6, 2.1), (16, 3.1), (23, 2.4), (25.4, .2), (22, -2.6), (12, -3.6), (3, -1.6)]
            cell = lambda u, v: (np.abs((u + v * .3) % 3.2 - 1.6) < .26) | (np.abs(v - .4) < .25); panel(s, poly, plane(o, U, unit(V3(-1, 0, .34 * (1 if y < 0 else 1)))), paintby('#bfeef0', (lambda u, v: u > 17, '#e8fff8'), (cell, '#5fa8b0'), (lambda u, v: v > .1 * u - .08 * (u - 8) + 1.6, '#3c7c88'), (lambda u, v: (u > 19) & (u < 22.4) & (v > .8), '#e0483c')), 'glow', res=.38)
    c = Clay(.34, .8); c.ball(T(0, 0, 1), (6.2, 4.4, 4.9), gr, ry=a, mat='shell'); c.ball(T(-1, 0, 3.6), (4, 3, 2.4), '#58b080', ry=a, mat='shell'); c.ball(T(8, 0, 1), (3, 3.2, 3), gr, mat='shell', group=1)
    L = 8
    for i in range(L): x = -6 - i * 2.9; b = -.035 * (i + 1) ** 2 * (1 - p.wind * 1.6) + (p.hit * .10 * i * i) * .4; c.ball(T(x, 0, 1.4 + b + 0), (1.95, 1.75 + .4 * (i == L - 2), 1.75 + .4 * (i == L - 2)), og if i % 2 else gd, mat='shell', group=2, k=.2)
    for y in (-1, 1): c.rod(T(-6 - L * 2.9, y * .6, 1.4 - .035 * 90), T(-9 - L * 2.9, y * 1.8, 1 - .035 * 90), .8, .2, gr, mat='shell', group=3)
    s.clay(c)
    for y in (-1, 1):
        q = T(9.4, y * 2.7, 2.4); s.ball(q, 3.1, '#d8303c', 'gem', 14); s.ball(q + (1, -1.7 if y < 0 else 1, 1.2), .85, '#ffd8d0', 'eye', 8); s.tube([T(10.6, y * 1, -1), T(13, y * .8, -2.4 - p.hit)], [.9, .2], gd, 'horn', 6, 2)
        for j, x in enumerate((3.6, 1, -1.6)): s.tube([T(x, y * 3, -2), T(x + 3 + p.hit * 3, y * 4.8, -5.4), T(x + 2 + p.hit * 6, y * 4, -10 + p.hit * 2)], [.75, .6, .2], '#22453e', 'shell', 6, 3)
    s.mark('head', T(10, 0, 1.6))
def c_rot(X, z, a, q): b = math.radians(a); return V3(X + q[0] * math.cos(b) + q[2] * math.sin(b), q[1], z - q[0] * math.sin(b) + q[2] * math.cos(b))

@foe(108, foot=9, turn=-30, tilt=13)
def croc(s, p):
    """霧纏いの大鰐。背に遺跡の柱と蓮を載せた、苔色の大鰐"""
    B = p.b * .6; X = -4 - p.wind * 5 + p.hit * 5 - p.hurt * 4; z = 19 + B - p.wind * 1.5; md, dk, lt, bl = '#4f9478', '#2a5a58', '#7cc494', '#dfe4b8'; c = Clay(.48, 2.4)
    c.ball((X, 0, z), (20, 12.6, 11), md); c.ball((X - 14, 0, z - 1), (11, 10.4, 9.4), md); c.ball((X + 2, 0, z - 4.4), (19, 11.4, 8), bl, k=.8)
    hd = V3(X + 21 + p.hit * 3, 0, z + 5.4 + B * .5 + p.hit * 2); up = math.radians(8 + p.hit * 24 + p.wind * 6 + p.b * 1.6); lo = math.radians(-8 - p.hit * 14); c.rod((X + 12, 0, z + 1), hd, 10.4, 8.4, md); c.ball(hd, (8, 8, 6.6), md)
    U = lambda x, y, h: hd + V3(x * math.cos(up) - h * math.sin(up), y, x * math.sin(up) + h * math.cos(up)); D = lambda x, y, h: hd + V3(x * math.cos(lo) - h * math.sin(lo), y, x * math.sin(lo) + h * math.cos(lo) - 2.4)
    c.box(U(13, 0, 1), (13.4, 5.4, 2.5), md, r=2.1, ry=-math.degrees(up), k=2.4); c.ball(U(25, 0, 2.6), (3.6, 4.6, 2.7), md, k=1.4); c.box(D(11.4, 0, -1.7), (13.6, 4.9, 1.9), bl, r=1.6, ry=-math.degrees(lo), k=1.4); c.box(D(12, 0, .4), (12.6, 3.7, .6), '#c4465c', r=.5, ry=-math.degrees(lo), k=.2)
    for y in (-1, 1):
        c.ball(U(1.6, y * 5.4, 5.6), (3.4, 2.8, 3), md, k=1); c.ball(U(26, y * 2, 4.6), (1.2, 1, .8), dk, k=.4)
        for x, a in ((X + 11, 1), (X - 14, -1)): st = p.hit * 3 * (a > 0) * (y < 0); c.limb([(x, y * 9.4, z - 2), (x + a * 1.6 + 1, y * 14.6, z - 8), (x + 2 + st, y * 15.4, 3)], [6.4, 4.7, 3.4], [md, dk]); c.ball((x + 3.6 + st, y * 15.4, 1.9), (4.4, 3.6, 1.9), dk)
    w = p.wave(.1) * 2 + p.wind * 6; c.limb([(X - 20, 0, z - 1), (X - 31, 1, z - 5 + p.wind * 3), (X - 39, 2, z + 3 + w * .3), (X - 41, 2, z + 15 + w * .8), (X - 36, 2, z + 25 + w)], [8.6, 6.6, 5, 3.4, .8], md, group=0)
    def skin(v, n, q):
        e = np.abs(q - np.array(rgb(md))).sum(1) < .05; r = shade(v, z - 8, z + 12, (dk, md, md, lt), .16, .22, 4); b = ((np.abs((v[:, 0] + .4 * v[:, 2]) % 5.2 - 2.6) < .42) | (np.abs((v[:, 2] - .3 * v[:, 0]) % 4.6 - 2.3) < .4)) & (np.abs(n[:, 1]) > .25); r = np.where(b[:, None], r * .84, r); f = np.abs(q - np.array(rgb(bl))).sum(1) < .05; q = np.where((f & (np.abs((v[:, 0]) % 4 - 2) < .4))[:, None], q * .86, q); return np.where(e[:, None], r, q)
    k = s.clay(c, tint=skin)
    for y in (-1, 1): # 背の突起、牙、目
        P = [(X + x, y * (4.4 + .8 * math.sin(x)), z + 11 * math.sqrt(max(0, 1 - ((x - 0) / 23) ** 2)) - .8) for x in range(-18, 13, 4)]; spikes(s, P, (-.4, y * .24, 1), 4, 1.7, '#9ad8a0', 'shell')
        eye(s, U(2.9, y * 6.6, 6.6), 1.9, '#ffb62e', side=y, size=.4); X_ = np.arange(6, 27, 3.3); spikes(s, [U(x, y * 4.9, -1.2) for x in X_], (.1, 0, -1), 3 + .8 * np.sin(X_ * 2), .85, '#fff8e0'); X_ = np.arange(7, 25, 3.3); spikes(s, [D(x, y * 4.4, 0) for x in X_], (0, 0, 1), 2.6, .75, '#fff8e0')
    T = [(X - 26, z - 1), (X - 31, z + 1.4), (X - 36.6, z + 3), (X - 38.4, z + 9)]; spikes(s, [(a, 1.4, b) for a, b in T], (.5, 0, 1), 4, 1.5, '#9ad8a0', 'shell')
    st, sd, sl = '#b4b8a4', '#7e8a84', '#dcd8bc'; o = V3(X - 6, -1, z + 9); M = (-.12, 0, 1) # 柱
    s.lathe([(0, 0), (6.8, 0, sd), (6.8, 2.4, sl), (5, 3, sd)] + [(4.6, 3.4 + i, st) for i in range(0, 13, 2)] + [(6, 17, sl), (6.6, 19.4, sl), (0, 19.6, sd)], st, 'stone', o, M, 20); 
    for a in np.linspace(-2.8, -.3, 5): b = o + V3(math.cos(a) * 4.7, math.sin(a) * 4.7, 4); s.tube([b, b + V3(-.12, 0, 1) * 12], [.42, .42], sd, 'stone', 5, 2)
    t = Clay(.4, .5); t.box(o + (-2.4, 0, 20.6), (6.4, 5.6, 2), st, r=.6, rz=14, mat='stone'); t.ball(o + (3, -3, 22.6), 3.6, st, cut=True); s.clay(t)
    g = ('#25584a', '#3f8a4a', '#7cbc50', '#c0e070'); moss(s, k, 200, lambda v, n: (n[:, 2] > .62) * (v[:, 0] > X - 22) * (v[:, 0] < X + 15) * (fbm3(v * .2, 3) > .38), g, 3, 1.4); vine(s, [o + (3, -4.6, 18), o + (2, -5.6, 10), o + (5, -5.4, 4), o + (8, -7, 0)], [.8, .7, .6, .3], '#3f7a34', '#8cc04c', 10, 3, 1.3)
    lily(s, (X + 8, -5.4, z + 9.8), 6, up=(.2, -.4, 1)); lotus(s, (X + 8, -5.4, z + 10.4), 5); lotus(s, (X - 17, -5, z + 8), 4.2, '#ffe0a0', '#fff6d8'); s.cards(np.array([o + (-3, -2, 22)] * 3), np.array([(0, -1, .4)] * 3), np.array([(-.5, 0, 1), (.1, 0, 1), (.6, 0, .9)]), 6, 1.7, '#a8d85c')
    s.mark('head', hd + (6, 0, 1)); s.mark('mouth', U(20, 0, -3))
