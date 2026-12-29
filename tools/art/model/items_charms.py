# 装飾品の絵。護符、指輪、腕輪、首飾りなど
import math
import numpy as np
from kit3 import *
from item import shape, item, Clay, Sub, SUBSTANCE
from gear_parts import *
from items_armor import GOLD, SILVER, LEAF, GREEN, RED, DARK, GILT, NONE, dk, lt, horns

def cord(s, w, top, low, col='#8a4c34', r=.55, mat='cloth'): s.tube([(-w * .55, .6, top), (-w, .6, top - 2.6), (-w * .5, .2, low + 1.4), (0, 0, low), (w * .5, .2, low + 1.4), (w, .6, top - 2.6), (w * .55, .6, top)], r, col, mat, 8, 6)
def loop(s, z, col='#c84838', r=2.6, h=4): s.tube([(-.5, 0, z), (-r, 0, z + h * .5), (-r * .6, 0, z + h), (r * .6, 0, z + h), (r, 0, z + h * .5), (.5, 0, z)], .5, col, 'cloth', 8, 5)
def ring(s, col, mat='gold', R=5.4, r=1.25, z=-2.6, engrave=None):
    s.tube([(R * math.cos(a), R * .34 * math.sin(a), z + R * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 33)], r, col, mat, 12, 1)
    if engrave: [s.ball((R * math.cos(a), -1.4 + R * .34 * math.sin(a), z + R * math.sin(a)), .5, engrave, 'glow', 8) for a in np.radians((200, 235, 270, 305, 340))]
def bezel(s, z, col=GOLD, r=2.2): s.lathe([(r * .5, -1.4), (r, -.3), (r * 1.08, .5), (r * .8, .6)], col, 'gold', (0, -.4, z), n=16); [s.ball((d * r * .9, -1.2, z + .9), .55, col, 'gold', 8) for d in (-1, 1)]
def bangle(s, col, mat='wood', rx=7, rz=5.4, r=1.5, z=0, n=33): s.tube([(rx * math.cos(a), 3 * math.sin(a), z + rz * math.sin(a)) for a in np.linspace(0, 2 * math.pi, n)], r, col, mat, 12, 1)
def round_(rx, rz, a, z=0): a = math.radians(a); return rx * math.cos(a), 3 * math.sin(a), z + rz * math.sin(a)

@shape
def charm1(s, m): loop(s, 5.6); s.slab([(-4.6, 0, -4.6), (0, 0, -8.6), (4.6, 0, -4.6), (4.6, 0, 6), (-4.6, 0, 6)], 1., '#a8703c', 'wood', bevel=.16); star(s, (0, -.2), 3., '#ffe08a', y=-1.4, mat='gold'); s.ball((0, -1.6, -.2), .9, RED, 'gem', 10)
@shape
def charm2(s, m):
    for k, c in enumerate((GREEN, '#8cbc4c')): s.tube([(6.4 * math.cos(a) + .7 * math.cos(9 * a + k * math.pi) * math.cos(a), 2.6 * math.sin(a) - .6 * math.sin(9 * a + k * math.pi), .4 + (5.2 + .7 * math.cos(9 * a + k * math.pi)) * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 73)], .85, c, 'leaf', 8, 1)
    [s.ball((math.cos(q) * 1.5, -4.2, -5 + math.sin(q) * 1.5), 1.15, '#ffffff', 'cloth', 10, (1, .6, 1)) for q in np.linspace(.3, 5.3, 5)]; s.ball((0, -5.2, -5), 1.1, '#ffd84a', 'glow', 10); leaf(s, (-2.4, -5.4), 200, 3.8, 1.3, LEAF, y=-3.6); leaf(s, (2.4, -5.4), -20, 3.8, 1.3, LEAF, y=-3.6)
@shape
def charm3(s, m): cord(s, 7, 8, -1); [horn(s, [(x, z, -.6), (x * 1.04, z - 2.6, -1.2), (x * .94, z - h, -.8)], r, '#e8d4a0', '#fffaf0') for x, z, h, r in ((-5, 1.4, 5, 1.1), (-2.7, -.2, 6.4, 1.3), (0, -.9, 8, 1.6), (2.7, -.2, 6.4, 1.3), (5, 1.4, 5, 1.1))]; [s.ball((x, -.8, z), .75, RED, 'gem', 10) for x, z in ((-3.9, .9), (-1.4, -.4), (1.4, -.4), (3.9, .9))]
@shape
def charm4(s, m): ring(s, '#c8d4e4', 'steel'); bezel(s, 3.6, '#c8d4e4'); s.gem((0, -.8, 3.4), 2.3, 6, '#b080f0'); star(s, (4.4, 6.6), 1.4, '#f0e0ff')
@shape
def charm5(s, m): bangle(s, '#8a5c38', 'wood', r=1.1); [s.ball(round_(7, 5.4, a), 2.1, '#f0a030', 'gem', 14) for a in (270, 214, 326, 160, 20, 90)]; [s.lathe([(1., -.5), (1.5, 0), (1., .5)], GOLD, 'gold', round_(7, 5.4, a), (math.sin(math.radians(a)), 0, -math.cos(math.radians(a))), 12) for a in (242, 298, 187, 353, 55, 125)]
@shape
def charm6(s, m): ring(s, GOLD); bezel(s, 2.6); s.lathe([(0, 0), (2.4, .4), (3., 2.2), (2.4, 4), (1.1, 5), (1., 6.6)], '#6ce08c', 'gem', (0, -.6, 3)); s.lathe([(1.3, 0), (1.4, 1.5), (0, 1.7)], '#b07c48', 'wood', (0, -.6, 9.2)); s.ball((-1, -3.2, 5.8), .5, '#ffffff', 'glow', 8)
@shape
def charm7(s, m): # 水蓮の耳飾り
    s.tube([(-1, 0, 5), (-1.6, 0, 7.4), (0, 0, 9), (1.8, 0, 8), (1.6, 0, 6)], .5, GOLD, 'gold', 8); [leaf(s, (math.sin(math.radians(a)) * .8, -.8), 90 - a, L, 1.6, c, y=-1 - k * .3, mat='leaf') for k, (a, L, c) in enumerate(((-84, 6.4, '#ff90b8'), (84, 6.4, '#ff90b8'), (-46, 6.6, '#ffb8d0'), (46, 6.6, '#ffb8d0'), (0, 6.4, '#ffe0ec')))]; s.ball((0, -3.4, -.2), 1.1, '#ffd84a', 'glow', 10); s.tube([(0, 0, -1), (0, 0, -3.4)], .4, GOLD, 'gold', 6, 2); drop(s, (0, -6.4), 1.8, '#58b8e8', 0)
@shape
def charm8(s, m): [wing(s, (d * 6., .6), 90 - d * 14, 7.4, '#ffffff', 3, d, y=1.4, w=1.6, step=26) for d in (-1, 1)]; bangle(s, '#3cb480', 'gem', 6.8, 3.4, 1.4, -2.6); s.ball((0, -3.6, -6), 1.5, GOLD, 'gold', 12); s.gem((0, -5, -7), .8, 2., '#ffffff')
@shape
def charm9(s, m): cord(s, 7, 8, 1.4, '#5c3428'); s.lathe([(1.6, -.8), (2.1, 0), (1.6, .8)], GOLD, 'gold', (0, -.4, .6), n=14); horn(s, [(0, .6, -.4), (1.6, -3, -.8), (.8, -6.4, -.8), (-2.6, -9, -.6)], 2.2, '#d8402c', '#ffb060'); [s.ball((x, -.4, z), .9, '#fff0d8', 'bone', 10) for x, z in ((-3.6, 3.2), (3.6, 3.2))]
@shape
def charm10(s, m): c = Clay(.3, 1.); c.ball((0, 0, -3), (6.2, 4.6, 5.2), '#f0a834', mat='cloth'); c.ball((0, 0, 2.2), (2.4, 2, 2), '#f0a834', mat='cloth'); c.ball((0, 0, 5.4), (4.6, 3, 2), '#f8c860', mat='cloth', group=2, k=.3); s.clay(c); s.lathe([(2.4, 2.6), (3.1, 3.3), (2.4, 4)], RED, 'cloth'); [s.tube([(d * .6, -2.6, 3.2), (d * 3.4, -3, 2.2), (d * 4.6, -3, -.4)], [.5, .45, .3], RED, 'cloth', 6) for d in (-1, 1)]; [flat(s, (x, -5., z), [(math.cos(a) * 1.35, math.sin(a) * 1.35) for a in np.linspace(math.pi / 6, math.pi * 13 / 6, 6, endpoint=False)][::-1], '#fff0a8', 'cloth', .3, .25, .75) for x, z in ((-1.4, -2.2), (1.4, -2.2), (0, -4.6))]
@shape
def charm11(s, m): cord(s, 7.4, 8, 1.6, '#4a3040'); [horn(s, [(x, z, -.6), (x + d * .8, z - 4, -1), (x - d * .6, z - h, -.8)], 1.7, '#e0582c', '#fff0d0') for x, z, h, d in ((-4.8, 2.6, 8, -1), (0, 1.4, 10, 1), (4.8, 2.6, 8, 1))]; [s.lathe([(1.3, -.6), (1.9, 0), (1.3, .6)], GOLD, 'gold', (x, -.6, z), n=12) for x, z in ((-4.8, 2.8), (0, 1.6), (4.8, 2.8))]
@shape
def charm12(s, m): # 金糸の組紐
    for k, c in enumerate(('#f0c040', '#c84c8c')): s.tube([((5.6 + .6 * math.cos(8 * a + k * math.pi)) * math.cos(a), 2 * math.sin(a) - .6 * math.sin(8 * a + k * math.pi), 3 + (4. + .6 * math.cos(8 * a + k * math.pi)) * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 65)], .85, c, 'cloth', 8, 1)
    for d, c in ((-1, '#c84c8c'), (1, '#6c58c8')): s.tube([(d * .6, -2.4, -1.4), (d * 2.6, -2.6, -3)], .5, '#f0c040', 'cloth', 6, 2); s.lathe([(0, 1.6), (1.4, 1.2), (1.3, 0), (1., -.4), (1.9, -4.8), (0, -4.8)], c, 'cloth', (d * 2.8, -2.6, -3.8), n=12); s.lathe([(1.2, -.5), (1.5, 0), (1.2, .5)], '#f0c040', 'gold', (d * 2.8, -2.6, -4.1), n=12)
    s.ball((0, -2.8, -1.2), 1.5, '#f0c040', 'gold', 12)
@shape
def charm13(s, m): ring(s, '#c8d4f0', 'steel'); bezel(s, 3.4, '#e8b84a', 2.6); s.ball((0, -.8, 5.6), 3., '#a8c8ff', 'gem', 18); s.ball((-1, -3.4, 6.8), .6, '#ffffff', 'glow', 8); star(s, (4.8, 8), 1.4, '#ffffff')
@shape
def charm14(s, m): bangle(s, '#6c7890', 'metal', r=1.5); [s.lathe([(1.5, -.9), (1.9, 0), (1.5, .9)], '#a8b4c8', 'metal', round_(7, 5.4, a), (math.sin(math.radians(a)), 0, -math.cos(math.radians(a))), 12) for a in (215, 325, 160, 20, 90)]; s.ball((0, -3.6, -5.2), 2.9, '#5c84e8', 'gem', 18); crescent(s, (0, -5.2), 3.4, .9, GILT, 200, 340, y=-4.6)
@shape
def charm15(s, m): bangle(s, '#4a3440', 'metal', r=1.5); [s.lathe([(.9, 0), (0, 2.6)], '#8c98b0', 'steel', round_(8, 6.2, a), (math.cos(math.radians(a)), 0, math.sin(math.radians(a))), 8) for a in (0, 38, 90, 142, 180, 215, 325)]; s.gem((0, -4, -8), 2.2, 6.4, '#e02c40'); [s.ball((d * 2.6, -3.6, -4.8), .8, '#e02c40', 'gem', 10) for d in (-1, 1)]
@shape
def charm16(s, m): ring(s, '#7a8298', 'metal', engrave='#58ecdc'); s.ball((0, -.8, 5.2), 2.9, '#38b8c0', 'gem', 18); s.tube([(4.6 * math.cos(a), -.8 + 3.6 * math.sin(a), 5.2 + 1.7 * math.cos(a) * .9) for a in np.linspace(0, 2 * math.pi, 25)], .45, GOLD, 'gold', 8, 1); star(s, (0, 5.2), 1.6, '#eafffa', y=-3.6); s.ball((4.4, -1.4, 6.8), .8, '#fff0b0', 'glow', 8)
@shape
def charm17(s, m): # 金鬣
    cord(s, 7, 8.4, 2, '#a83c34'); [edge_blade(s, [(x * .5, 1.6), (x * .85, -3), (x, z)], [.8, 1.25, 0], .4, NONE, y=-.8 - .1 * (4 - abs(x) * .5), cols=('#fff0a0', '#f8cc50', '#d89828', '#fff0a0')) for x, z in ((-5.6, -4.6), (5.6, -4.6), (-3.8, -6.8), (3.8, -6.8), (-1.8, -8.2), (1.8, -8.2), (0, -9.2))]; s.lathe([(0, .9), (2.2, .7), (2.6, 0), (2.2, -.7)], '#d8402c', 'gem', (0, -2.2, 2), (0, -1, .2), 14); [s.ball((d * 4.4, -.4, 3.8), .95, GOLD, 'gold', 10) for d in (-1, 1)]
@shape
def charm18(s, m): ring(s, GOLD, z=-3.4, engrave='#ff8a3c'); bezel(s, 2.6, GOLD, 2.6); flame(s, (0, 5.8), 3.6, -1.4)
@shape
def charm19(s, m): # 樹心の護符
    ringx(s, (0, 7.4), 1.8, .55, GOLD, 'gold'); c = Clay(.3, .8); [c.ball((d * 2.4, 0, .6), (3.4, 2.6, 3.3), '#ffb030', mat='gem') for d in (-1, 1)]; c.rod((0, 0, -.6), (0, 0, -6), 3.6, .6, '#ffb030', mat='gem'); s.clay(c); [s.tube([(d * .4, -1, -7.8), (d * 5, -2.4, -4), (d * 6.4, -2, .6), (d * 4.6, -2, 4)], [1.1, 1., .8, .25], '#7a5030', 'wood', 8) for d in (-1, 1)]; leaf(s, (-.4, 3), 128, 4.4, 1.6, LEAF, y=-1.8); leaf(s, (.4, 3), 52, 4.4, 1.6, GREEN, y=-1.8); star(s, (0, -.6), 1.7, '#fffbe0', y=-3.2)
@shape
def charm20(s, m): ring(s, '#4c8a58', 'scale', r=1.5); [horn(s, [(d * 2, 2.6, -.8), (d * 3.2, 4.8, -1), (d * 2.4, 7.4, -1.4)], 1., '#4c8a58') for d in (-1, 1)]; s.gem((0, -.8, 2.4), 2.3, 8, '#8cc8ff'); [s.gem((d * 2., -.4, 2.6), 1., 3.8, '#d8f0ff', (d * .6, 0, 1)) for d in (-1, 1)]
for i in range(20): item(f'charm{i + 1}', eval(f'charm{i + 1}'), NONE, tilt=0)

# ---- 変わり種 ----
@shape
def hunter(s, m): cord(s, 7.2, 8, 0, '#7a4a30'); leaf(s, (-1.6, .6), 240, 6.4, 1.6, '#e06048', y=-.6); leaf(s, (1.8, .6), -56, 6.4, 1.6, GREEN, y=-.6); horn(s, [(0, .8, -1.2), (.9, -3.4, -1.6), (-.6, -8.4, -1.2)], 1.9, '#ead6a8', '#ffffff'); s.lathe([(1.7, -.7), (2.2, 0), (1.7, .7)], GOLD, 'gold', (0, -1.2, .8), n=12); [s.ball((d * 3.6, -.6, 2), .95, '#58c8e8', 'gem', 10) for d in (-1, 1)]
@shape
def crown(s, m): horns(s, 1.2, -1.6, '#9a6a3c', '#e8d0a0', 1.6, r=1.2); [s.tube([(d * 2.4, 0, -.6), (d * 3., 0, 3), (d * 2.2, 0, 5.6)], [.9, .7, .2], ['#9a6a3c', '#e8d0a0'], 'horn', 8) for d in (-1, 1)]; s.ball((0, -.6, -3), 2.8, '#8a5a34', 'wood', 14); s.gem((0, -3, -4.6), 1.3, 3.6, '#6ce08c'); [leaf(s, (d * 1.4, -4), d_, 5.2, 1.7, c, y=-1.6) for d, d_, c in ((-1, 206, LEAF), (1, -26, LEAF), (-1, 246, GREEN), (1, -66, GREEN))]
@shape
def unbowed(s, m): [s.slab([(d * .4, .2, 1.4), (d * 3.2, .2, 1.4), (d * 5.8, .2, 9), (d * 2.4, .2, 9)][::d], .4, c, 'cloth', bevel=.12) for d, c in ((-1, '#d8483c'), (1, '#b83434'))]; s.slab([(-4.8, 0, -3), (0, 0, -8.4), (4.8, 0, -3), (4.8, 0, 2.6), (0, 0, 3.8), (-4.8, 0, 2.6)], .9, GOLD, 'gold', bevel=.1); s.slab([(-3.5, -1, -2.6), (0, -1, -6.6), (3.5, -1, -2.6), (3.5, -1, 1.6), (0, -1, 2.5), (-3.5, -1, 1.6)], .5, '#3c5ca8', 'metal', bevel=.12); [s.tube([(d * 2, -1.8, -4), (-d * 2, -1.8, .6)], [.55, .4], '#e8f0f8', 'steel', 8, 2) for d in (-1, 1)]; s.ball((0, -2., -1.7), 1., '#ff6a50', 'gem', 10)
@shape
def stormeye(s, m): s.ball((0, 0, 0), 5.2, '#6c48b8', 'gem', 20, (1.45, .6, 1)); s.ball((0, -2.8, 0), 3., '#ffe050', 'glow', 18, (1, .4, 1)); s.ball((0, -4., 0), 1.6, DARK, 'dark', 12, (.4, .3, 1.5)); ringx(s, (0, 0), 0, .1, GOLD); s.tube([(7.6 * math.cos(a), -.6, 5.3 * math.sin(a) * (1 - .1 * abs(math.cos(a)))) for a in np.linspace(0, 2 * math.pi, 29)], .75, GOLD, 'gold', 8, 1); [flat(s, (x, -.4, z), [(p * k * fx, q * k * fz) for p, q in ((-.4, -2.6), (1.7, .5), (.5, .4), (1, 2.6), (-1.5, -.4), (-.2, -.3))][::int(fx * fz)], '#fff08a', 'glow', .3) for x, z, k, fx, fz in ((-6.6, 5.8, .9, -1, 1), (6.6, 5.8, .9, 1, 1), (-6.6, -5.8, .9, -1, -1), (6.6, -5.8, .9, 1, -1))]
@shape
def twins(s, m): s.tube([(-4, 0, 3.4), (-3, 0, 7), (0, 0, 8.6), (3, 0, 7), (4, 0, 3.4)], .55, '#d8483c', 'cloth', 8); s.ball((0, -.4, 8.4), 1.2, GOLD, 'gold', 10); [(s.slab([(x - 2.6, 0, -3.4), (x, 0, -8), (x + 2.6, 0, -3.4), (x + 2.6, 0, 1.4), (x, 0, 3.8), (x - 2.6, 0, 1.4)], .9, c, 'gem', bevel=.2), star(s, (x, -1.6), 1.7, '#ffffff', y=-1.4), s.lathe([(.7, -.5), (1.2, 0), (.7, .5)], GOLD, 'gold', (x, 0, 3.6), n=10)) for x, c in ((-3.8, '#ff7ca0'), (3.8, '#5ca8f4'))]
@shape
def mane(s, m): # 獅子の尾飾り
    ringx(s, (0, 6.6), 2.4, .8, GOLD, 'gold'); s.tube([(0, 0, 4.4), (-1.6, 0, 1.6), (.6, 0, -1.4)], [1., 1.1, 1.1], '#d89838', 'fur', 10); [edge_blade(s, [(.6, -1), (.6 + x * .8, -4.4), (.6 + x * .5, z)], [.9, 1.6, 0], .5, NONE, y=-.6 - .12 * (4 - abs(x)), cols=(a, b, c, a)) for x, z, a, b, c in ((-4.2, -6.4, '#ffd870', '#d88830', '#a85c20'), (4.2, -6.4, '#ffd870', '#d88830', '#a85c20'), (-2.4, -8.6, '#ffe48c', '#e8a03c', '#b86c24'), (2.4, -8.6, '#ffe48c', '#e8a03c', '#b86c24'), (0, -9.8, '#fff0b0', '#f0b848', '#c88030'))]; s.lathe([(1.2, -.8), (1.9, 0), (1.2, .8)], '#3cb480', 'gem', (.5, -.2, -1), n=12)
@shape
def rebirth(s, m): ringx(s, (0, 8), 1.7, .55, GOLD, 'gold'); s.lathe([(0, -8), (3.4, -7), (5.4, -3.8), (5.2, -.4), (3.4, 3.6), (1.4, 5.8), (0, 6.4)], '#f0a030', 'gem', n=20); s.lathe([(1.2, 5), (2, 5.6), (1.3, 6.6), (0, 6.8)], GOLD, 'gold'); s.tube([(0, -5.4, -5), (0, -5.8, -1.4)], .4, '#3c7c3c', 'leaf', 6, 2); leaf(s, (0, -2), 138, 3.8, 1.5, '#8ce060', y=-5.4); leaf(s, (0, -2), 42, 3.8, 1.5, '#5cc058', y=-5.4); s.ball((-2.4, -4.2, 1.6), .7, '#fff6d0', 'glow', 8, (1, .5, 1.8))
for k, f in dict(hunter=hunter, crown=crown, unbowed=unbowed, stormeye=stormeye, twins=twins, mane=mane, rebirth=rebirth).items(): item(k, f, NONE, tilt=0)
