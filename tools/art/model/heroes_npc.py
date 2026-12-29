# 町の人（ギルドの長、ショップの店主、宿屋の女将、施療師、酒場の主人）。待機の4枚だけを出力する
import math
import numpy as np
from kit3 import *
from hero import npc
SKIN, GOLD = '#ffd2a8', '#e8b84a'
BR = lambda y: [((3.7, y * 3.2, 1.0), (4.75, y * 2.1, 1.15), (4.95, y * .9, .75), .62)] # 眉

@npc
def npc0(s, b, o):
    """ギルドの長。白髪と長い顎鬚、赤い外套、金の留め具"""
    H = ('#7c8494', '#b4bcc6', '#f2f4f4'); b.face(SKIN); b.eyes('#5a7a9a')
    b.hair(H, [((2.2, y, 4), (3.6, y * 1.2, 3.7), (4.4, y * 1.35, 2.4), 1.1) for y in (-2.8, -1, 1, 2.8)] + [((.4, y * 4.4, 2), (.3, y * 5.2, -1), (-.2, y * 5, -4.4), 1.25) for y in (-1, 1)] + [((-3.4, y, 0), (-5.2, y * 1.1, -2.6), (-5.2, y * 1.2, -5.4), 1.4) for y in (-3, -1, 1, 3)] + [q for y in (-1, 1) for q in BR(y)])
    b.hair(H, [((3.6, y, -2.7 - abs(y) * .1), (5, y * 1.0, -4.8), (4.8, y * .55, -8.4 + abs(y) * .7), 1.25) for y in (-3, -1.8, -.6, .6, 1.8, 3)] + [((4.6, y * .3, -2.5), (5.3, y * 1.5, -2.9), (4.9, y * 2.9, -4), .8) for y in (-1, 1)], shell=False)
    red, dk = '#a8343c', '#5e1c2a'; b.legs('#4c5266', '#5a4038', cuff=GOLD); b.torso(red, red, (2.9, 3.3, 2.7)); b.arms(red, SKIN, None, r=(1.6, 1.5, 1.5)); b.skirt(red, 4.6, (2.6, 4), open_=70, hem=GOLD)
    c = b.on(b.B); c.ring((-.3, 0, 2.3), 2.9, 1.05, dk, ry=-8, mat='fur', group=11); [c.ball((.1, y * 3.5, 1.9), (1.7, 1.4, 1.1), '#7f88a0', mat='steel', group=9, k=.2) for y in (-1, 1)]; c.pop(); s.gem(b.t(3, 0, 1.4), .8, 1.7, '#5ad0f0')
    b.cape(dk, 9, 3.6, 1.3, GOLD); c = b.on(b.W); c.ring((0, 0, .5), 2.7, .45, '#6a3f2a', mat='leather', group=7); c.box((2.8, 0, .5), (.35, .8, .65), GOLD, .15, mat='gold', group=8); c.pop()

@npc
def npc1(s, b, o):
    """ショップの店主。橙色の頭巾、青い胴着、前掛け"""
    H = ('#2c1c24', '#5e3a40', '#94646a'); b.face(SKIN); b.eyes('#6a4a2a')
    b.hair(H, [((2.6, y, 2.8), (4.6, y * 1.15, 1.5), (4.9, y * 1.3, -.4 + d), .95) for y, d in ((-3, 0), (-1.5, .7), (.2, .2), (1.8, .8), (3.1, 0))] + [((.6, y * 4.3, 1), (.9, y * 5.1, -2), (1.4, y * 4.6, -4.6), 1.05) for y in (-1, 1)] + [((-3.8, y, -.6), (-5.6, y * 1.1, -2), (-6.2, y * 1.25, -4.4), 1.25) for y in (-3, -1, 1, 3)])
    ora, dk = '#ee7c2c', '#b84a1c'; c = b.on(b.H); c.ball((-.7, 0, 2.5), (5.9, 5.8, 4.2), ora, mat='cloth', group=12, k=.6); c.ball((0, 0, -3.1), (9, 9, 4.6), dk, mat='cloth', group=12, cut=True, k=.4); c.ring((-.5, 0, 1.7), 5.7, .75, '#ffc44a', ry=6, mat='cloth', group=13); c.ball((-6.3, .5, 1.6), (1.2, 1.3, 1.2), ora, mat='cloth', group=14); c.pop()
    f, q = b.sw; t = b.h(-6.6, .6, 1.4); [s.tube([t, t + V3(-1.4, .5 * y, -1.6), t + V3(-1.6 - f * 3, .9 * y + q * 2, -4.2)], [.7, 1, .3], [ora, dk], 'cloth', 6, 5) for y in (-1, 1)]
    s.gem(b.h(5.1, 0, 2.7), .7, 1.6, '#6ff0a8'); blue = '#2f80a4'; b.legs('#6a4a3a', '#8a5636'); b.torso(blue, blue); b.arms('#e8dcc0', SKIN, None, r=(1.5, 1.3, 1.25)); b.skirt(blue, 5.6, (2.3, 3.8), hem='#16506e'); b.skirt('#f2e8cc', 5, (2.5, 3.95), front=125)
    c = b.on(b.B); c.box((2.1, 0, .2), (.7, 1.5, 1.9), '#f2e8cc', .5, mat='cloth', group=16); c.pop(); c = b.on(b.W); c.ring((0, 0, .5), 2.45, .5, GOLD, mat='cloth', group=7); c.pop(); s.ball(b.w(2.4, 1.8, -.6), .8, '#c08a4a', 'leather', 10)

@npc
def npc2(s, b, o):
    """宿屋の女将。結い上げた栗色の髪、葡萄色の服、白い前掛け"""
    H = ('#6e2f1e', '#b4602c', '#eea05a'); b.face(SKIN); b.eyes('#2f8a5a')
    b.hair(H, [((2.6, y, 3.5), (4.8, y * 1.2, 2.4), (4.7, y * 1.75, .2), 1.15) for y in (-2.6, -1.2, 1.2, 2.6)] + [((1.2, y * 4.1, 1.4), (1.7, y * 5, -1.6), (1.6, y * 4.3, -4.2), 1.0) for y in (-1, 1)])
    t = b.h(-1.8, 0, 6.6); s.ball(t, 2.5, H[1], 'hair', 14, (1.05, 1.05, .9)); s.ball(t + V3(0, 0, .5), 2, H[2], 'hair', 14, (1, 1, .8)); c = b.on(b.H); c.ring((-1.6, 0, 5), 2.1, .5, '#f0e8f8', ry=-14, mat='cloth', group=13); c.pop(); s.ball(b.h(1, 2.2, 6.2), .8, '#ff8ab4', 'cloth', 10); s.ball(b.h(1.5, 2.2, 6.2), .35, '#ffe48a', 'gold', 8)
    w, wh = '#8e3f70', '#faf4ea'; b.legs('#f0dcc0', '#7a4a36'); b.torso(w, w); b.arms(w, SKIN, None, r=(1.75, 1.3, 1.15)); b.skirt(w, 5.8, (2.3, 4.3), hem='#5a2450'); b.skirt(wh, 5.1, (2.5, 4.45), front=135)
    c = b.on(b.B); c.box((2.05, 0, .1), (.7, 1.45, 1.8), wh, .5, mat='cloth', group=16); c.ring((0, 0, 2.5), 1.9, .55, wh, mat='cloth', group=11); c.pop(); s.gem(b.t(2.6, 0, 2.2), .6, 1.4, '#ffcf5a'); c = b.on(b.W); c.ring((0, 0, .5), 2.4, .45, '#f0c458', mat='cloth', group=7); c.pop()
    [b.c.ring(b.el[k] * .5 + b.ha[k] * .5, 1.3, .4, wh, mat='cloth', group=20 + (k == 'L')) for k in 'RL']

@npc
def npc3(s, b, o):
    """施療師。白い帽子、青灰色の髪、金縁の眼鏡、緑の掛け布"""
    H = ('#3a4a5e', '#66809a', '#a8c4d4'); b.face(SKIN); b.eyes('#3a5ab0')
    b.hair(H, [((2.6, y, 2.8), (4.6, y * 1.15, 1.4), (4.9, y * 1.35, -.2), 1.) for y in (-3, -1.5, 0, 1.5, 3)] + [((.8, y * 4.2, 0), (1, y * 5, -4), (1.2, y * 4.2, -8), 1.3) for y in (-1, 1)] + [((-3.6, y, -1), (-5.4, y * 1.1, -4), (-5, y * 1.2, -8), 1.4) for y in (-3, -1, 1, 3)])
    wh, g = '#f4f8f4', '#3cb07a'; c = b.on(b.H); c.rod((-.6, 0, 3.6), (-.9, 0, 6), 5, 4.7, wh, mat='cloth', group=12, k=.4); c.ring((-.5, 0, 3), 5.2, .55, g, ry=5, mat='cloth', group=13); c.box((4.2, 0, 5), (.4, .45, 1.3), g, .1, mat='cloth', group=14); c.box((4.2, 0, 5), (.4, 1.3, .45), g, .1, mat='cloth', group=14); [c.ring((4.75, y * 2.05, -1.3), 1.25, .22, GOLD, ry=90, mat='gold', group=15) for y in (-1, 1)]; c.rod((4.9, -.8, -1.2), (4.9, .8, -1.2), .2, .2, GOLD, mat='gold', group=15); c.pop()
    b.legs('#dfe8e4', '#6a5a4a'); b.torso(wh, wh); b.arms(wh, SKIN, None, r=(1.6, 1.5, 1.6)); b.skirt(wh, 6, (2.3, 4), hem=g); [s.tube([b.t(-.3, y * 1.8, 2.8), b.t(2.7, y * 1.3, 1), b.w(3, y * 1.2, -.6), b.w(3.6, y * 1.4, -4)], [.7, .85, .9, .9], g, 'cloth', 8, 6) for y in (-1, 1)]

@npc
def npc4(s, b, o):
    """酒場の主人。禿げ上がった頭、大きな口髭、緑の上着、生成りの前掛け"""
    H = ('#3e241c', '#744630', '#a8704a'); b.face('#f8c49a'); b.eyes('#5a3a24')
    b.hair(H, [((-.4, y * 4.2, 1), (-.4, y * 5.1, -1.2), (.2, y * 4.7, -3), 1.25) for y in (-1, 1)] + [((-3.8, y, .6), (-5.2, y * 1.1, -.8), (-5.2, y * 1.2, -2.8), 1.3) for y in (-3, -1, 1, 3)] + [q for y in (-1, 1) for q in BR(y)] + [((4.7, y * .4, -2.6), (5.5, y * 2, -2.7), (5.1, y * 4, -1.7), 1.15) for y in (-1, 1)] + [((4.7, y * .3, -2.8), (5.4, y * 1.2, -3.4), (5, y * 2.7, -3.9), .9) for y in (-1, 1)], shell=False)
    gr, cr = '#5c8c3a', '#f0e4c4'; b.legs('#6a5040', '#4a3028'); b.torso(gr, gr, (3.3, 3.6, 3)); b.arms(gr, '#f8c49a', '#f8c49a', r=(1.85, 1.6, 1.4), glove=1.4); b.skirt(gr, 3, (3, 3.9)); b.skirt(cr, 5.4, (3.2, 4.25), front=135)
    c = b.on(b.B); c.ball((.8, 0, -1.6), (3.1, 3.3, 2.9), cr, mat='cloth', group=16, k=.4); c.box((2.5, 0, .9), (.7, 1.5, 1.7), cr, .5, mat='cloth', group=16); c.ring((0, 0, 2.5), 2, .55, '#c84a3c', mat='cloth', group=11); c.pop(); c = b.on(b.W); c.ring((.2, 0, .4), 3.2, .4, '#7a4526', mat='leather', group=7); c.pop()
    s.tube([b.t(-1, 3.2, 2.7), b.t(1.4, 3.9, 1.8), b.t(2.2, 3.2, -1.2)], [1, 1.1, .7], '#fff8ec', 'cloth', 7, 6) # 肩の布巾
