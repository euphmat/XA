# 胴と頭の防具の絵。素材（LOOKS）ごとに、色と形の特徴を変える
import math
import numpy as np
from kit3 import *
from item import shape, item, Clay, Sub, SUBSTANCE
from gear_parts import *
import items_weapons
GOLD, SILVER, LEAF, GREEN, RED, DARK = '#e8b84a', '#c8d4e4', '#7cd068', '#4fae5c', '#e0483c', '#241a2c'
GILT, BLUE = Sub(('gold', '#e8b84a'), ('gold', '#fff0b0')), Sub(('gem', '#7cb8f0'), ('gem', '#e8f8ff'))
NONE = Sub(('cloth', '#808080'))
def dk(c, t=.35): return mix(c, '#1c1230', t)
def lt(c, t=.35): return mix(c, '#ffffff', t)

# ---- 衣服 ----
def robe(s, c, trim, belt=None, hem=None, lap=True, wide=2.9, long=True, folds=True, cuff=None):
    """袖のある長衣"""
    lo = -8.8 if long else -7; hem = hem or trim; P = [(2., 8.2, c), (4.5, 6.8, c), (4.7, 4, c), (3.8, .4, c), (4.8, -3, c), (6.6, lo + 1.5, c), (6.65, lo + 1.45, hem), (7., lo, hem)]; shell(s, P, .6)
    for d in (-1, 1):
        Q = [(d * 3.6, .3, 6.3), (d * 6.4, .2, 3.4), (d * 8.3, 0, -.6)]; s.tube(Q, [1.9, 2.1, wide], c, 'cloth', 14, 5); u = unit(V3(*Q[2]) - V3(*Q[1])); s.lathe([(wide * 1.02, -1.1), (wide * 1.12, -.8), (wide * 1.14, .2), (wide * .9, .3), (0, .1, DARK)], cuff or trim, 'cloth', Q[2], u, 16)
    s.ball((0, -.6, 8.3), 1.9, DARK, 'dark', 12, (1, .8, .45))
    if lap: [s.tube([(d * 2.1, -1.2, 8.5), (d * 1.5, -2.6, 6.6), (0, -3.2, 3.9 - .1 * d)], [.75, .75, .6], trim, 'cloth', 8) for d in (1, -1)]
    if folds: [s.tube([(x, -2.7, -1.6), (x * 1.6, -4., lo + 1.8)], [.12, .34], dk(c), 'cloth', 6, 2) for x in (-2.6, 2.6)]
    if belt: girdle(s, .5, 4.1, 2.75, .85, belt, 'leather')
def cloak(s, c, lining, inner, clasp=GOLD, hem=None, collar=None, w=8.4):
    """前の開いた外套"""
    hem = hem or c; shell(s, [(2.6, 8.4, c), (5.4, 6.6, c), (6.8, 2, c), (w - .4, -7, c), (w - .38, -7.05, hem), (w, -8.8, hem)], .62); flat(s, (0, -5.4, -2.4), [(0, 8.6), (-1.7, 3), (-3.6, -6.3), (3.6, -6.3), (1.7, 3)], lining, 'cloth', .2); flat(s, (0, -5.8, -2.6), [(0, 6.6), (-1., 2), (-2.4, -6), (2.4, -6), (1., 2)], inner, 'cloth', .2)
    for d in (-1, 1): s.tube([(d * 1.2, -4.6, 5.8), (d * 2.5, -5.8, -1), (d * 4, -5.9, -8.6)], [.45, .6, .6], lt(c, .2), 'cloth', 8); s.tube([(d * 5, -3.4, 3.6), (d * 6.6, -4, -7.6)], [.12, .35], dk(c), 'cloth', 6, 2)
    c2 = collar or c; s.tube([(2.9 * math.cos(a), 2.1 * math.sin(a) - .4, 7.6 + .7 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 17)], 1.5, c2, 'cloth', 10, 1); s.ball((0, -.2, 8.8), 1.9, DARK, 'dark', 12, (1, .7, .4)); s.ball((0, -3.6, 6.2), 1.2, clasp, 'gold', 12)
@shape
def cloth1(s, m): robe(s, '#b0764a', '#e8d4a8', '#5c3a28', hem='#8a5434', long=False, wide=2.3); s.ball((0, -3.4, .5), 1.1, GOLD, 'gold', 10); s.slab([(2.2, -4.2, -4.4), (5, -3.8, -4.4), (4.8, -3.6, -1.6), (2.2, -3.8, -1.6)], .3, '#8a5434', 'leather')
@shape
def cloth2(s, m): cloak(s, '#5c9440', '#7c5434', '#a87848', '#d8a860', collar='#8cbc54'); [s.clump((x, -4.2, z), (1.8, 1., 1.1), 14, 1.5, ['#4a8038', '#74b04c', '#a4d468']) for x, z in ((-4.4, 5.4), (4.6, 5), (-6, -4), (6, -1.6))]
@shape
def cloth3(s, m): robe(s, '#7c50b8', '#f0c860', '#e8b84a', wide=3.2); star(s, (0, 2.2), 1.5, '#fff4b0', y=-3.8); [star(s, (x, z), .9, '#e8c8ff', y=-4.8) for x, z in ((-3, -4.6), (1.2, -5.8), (3.8, -3.6))]
@shape
def cloth4(s, m): robe(s, '#48a8c0', '#e8f8f8', '#2c6c98', wide=3.3); [s.tube([(x, -4.6 + abs(x) * .1, z + .7 * math.sin(x * 1.5)) for x in np.linspace(-4.6 + k, 4.6 - k, 13)], .36, '#c8f4f4', 'cloth', 6, 1) for k, z in ((0, -5.6), (.6, -3.4))]; drop(s, (0, .2), .9, '#a8ecff', -3.4)
@shape
def cloth5(s, m): robe(s, '#f0a030', '#fff0c8', '#8a4c2c', wide=3.1, hem='#c86c24'); [flat(s, (x, -4.6, z), [(math.cos(a) * 1.3, math.sin(a) * 1.3) for a in np.linspace(math.pi / 6, math.pi * 13 / 6, 6, endpoint=False)][::-1], '#ffd868', 'cloth', .3, .25, .8) for x, z in ((-1.7, -5), (1.7, -5), (0, -2.6))]; s.ball((0, -3.4, .5), 1., GOLD, 'gold', 10)
@shape
def cloth6(s, m): cloak(s, '#c8402c', '#5c2430', '#f0b050', GOLD, hem='#f0903c', collar='#e86c30'); maple(s, (-5, -1.8), 2.2, '#ffb848', y=-5., d=110); maple(s, (5.4, -4.6), 2., '#ffa03c', y=-5.2, d=70); maple(s, (5, 3.4), 1.6, '#ffc860', y=-4.4, d=60)
@shape
def cloth7(s, m): # 夜羽
    cloak(s, '#34407c', '#1c2048', '#5c6cb0', '#fff0b0', collar='#5868b0', w=8.8); [edge_blade(s, [(d * (6.1 - k * .9 + r * .5), 4.6 - r * 3.4), (d * (6.6 - k * .9 + r * .5), 2 - r * 3.4), (d * (6.4 - k * .9 + r * .5), -.8 - r * 3.4)], [.9, 1.25, 0], .3, NONE, y=-4.6 - .2 * k + .3 * r, cols=('#8c9ce0', '#6478c8', '#5064b0', '#8c9ce0')) for d in (-1, 1) for r in range(3) for k in (0, 2)]
@shape
def cloth8(s, m): robe(s, '#484058', '#7cf0e0', '#2c2438', wide=3.4, hem='#2ca8a0'); flame(s, (0, -4.6), 2.2, -4.6, ('#28b8b0', '#6cf0dc', '#eafffa')); flame(s, (-4.4, -5.8), 1.2, -3.6, ('#28b8b0', '#6cf0dc', '#eafffa')); flame(s, (4.4, -5.8), 1.2, -3.6, ('#28b8b0', '#6cf0dc', '#eafffa'))
@shape
def cloth9(s, m): # 風羽
    [wing(s, (d * 4, 5.6), 90 - d * 48, 7.4, '#ffffff', 4, d, y=1.8, w=1.6, step=22) for d in (-1, 1)]; robe(s, '#f4eedc', '#e8b84a', '#4fae6c', wide=2.9); s.slab([(-1.3, -4.6, -8.4), (1.3, -4.6, -8.4), (1.1, -3.6, -.4), (-1.1, -3.6, -.4)], .25, '#5cb878', 'cloth', bevel=.1); s.gem((0, -3.8, -.6), .9, 2.4, '#6ce0a0')
@shape
def cloth10(s, m): robe(s, '#b8dcf8', '#ffffff', '#5c90d8', wide=3.4, hem='#6ca8e8'); [s.gem((x, -4.4 + abs(x) * .14, -8.6), .9, 3.2, '#e8f8ff') for x in (-5.4, -2.8, 0, 2.8, 5.4)]; s.gem((0, -3.6, -.8), 1.1, 3., '#5c9cf0'); [s.gem((d * 4.6, -1, 6.6), .8, 3., '#8cc4f8', (d, 0, 1.2)) for d in (-1, 1)]
for i in range(10): item(f'cloth{i + 1}', eval(f'cloth{i + 1}'), NONE, tilt=0)

# ---- 鎧 ----
def cuirass(s, c, trim, under='#4a3a40', mat='metal', pad=None, skirt=None, chest=True, neck=True, tm='gold', pr=2.9):
    """胸甲。pad は肩当ての色、skirt は草摺の色"""
    pad, skirt = pad or c, skirt or c; [s.slab([(x - 1.9, -3.2, -8.2 + abs(x) * .22), (x + 1.9, -3.2, -8.2 + abs(x) * .22), (x * .8 + 1.6, -2.6, -2.8), (x * .8 - 1.6, -2.6, -2.8)], .5, skirt, mat, bevel=.16) for x in (-3.7, 3.7, 0)]
    shell(s, [(2.6, 7.6, c), (4.9, 6.2, c), (5.4, 3, c), (4.3, -1.6, c), (4.8, -3.4, c), (0, -3.4, c)], .62, mat=mat)
    if chest: q = Clay(.3, .4); [q.ball((d * 2.3, -1.9, 3.4), (2.6, 1.7, 2.3), lt(c, .1), mat=mat) for d in (-1, 1)]; s.clay(q)
    girdle(s, -2.2, 4.75, 3.05, .75, trim, tm)
    for d in (-1, 1): q = Clay(.3, .5); q.ball((d * 6, 0, 5), (pr, 2.7, pr * .9), pad, mat=mat, ry=d * 18); q.ball((d * 6.3, 0, 2.6), (pr * 1.1, 3, 1.6), pad, cut=True); s.clay(q); s.tube([(d * (6 + (pr + .1) * math.cos(a)), -2.6 * math.sin(a), 3.7 - d * .3 * math.cos(a) * d) for a in np.linspace(0, math.pi, 11)], .6, trim, tm, 8, 1)
    if neck: s.tube([(2.7 * math.cos(a), 1.9 * math.sin(a), 7.5) for a in np.linspace(0, 2 * math.pi, 15)], .75, trim, tm, 8, 1); s.ball((0, 0, 7.7), 2., DARK, 'dark', 12, (1, .7, .3))
@shape
def mail1(s, m): cuirass(s, '#a8683c', '#d8b888', mat='leather', tm='leather', skirt='#8a5230', chest=False); [s.tube([(-1., -3.4, z), (1., -3.4, z - .6)], .3, '#f0dcb0', 'cloth', 6, 2) for z in (5, 3.2, 1.4)]; s.tube([(0, -3.2, 6), (0, -3.3, 0)], .28, '#5c3424', 'dark', 6, 2)
@shape
def mail2(s, m): # 甲殻
    cuirass(s, '#3ca878', '#ead6a8', mat='shell', tm='bone', chest=False); [girdle(s, z, w, w * .66, .62, '#a8f0c8', 'shell', 200, 340, droop=1.2) for z, w in ((5.4, 4.8), (3.2, 5.1), (1, 4.8))]; [horn(s, [(d * 6.4, 7), (d * 7.8, 9.2)], 1., '#ead6a8') for d in (-1, 1)]
@shape
def mail3(s, m): # 石面
    cuirass(s, '#8a90a0', '#e8b84a', mat='stone', chest=False); [s.ball((d * 1.9, -3.2, 4), 1.05, DARK, 'dark', 10, (1.1, .5, .7)) for d in (-1, 1)]; [s.ball((d * 1.9, -3.7, 4), .45, '#68e0a0', 'glow', 8) for d in (-1, 1)]; s.slab([(-.6, -3.9, 1.6), (.6, -3.9, 1.6), (.35, -3.7, 4.8), (-.35, -3.7, 4.8)], .4, '#b8bcc8', 'stone'); s.slab([(-1.8, -3.5, -.4), (1.8, -3.5, -.4), (1.6, -3.5, .5), (-1.6, -3.5, .5)], .3, DARK, 'dark')
@shape
def mail4(s, m): # 霧鰐
    cuirass(s, '#4898ac', '#d8e8f0', mat='scale', tm='steel', chest=False, pad='#2c6c88'); scales(s, 4.9, 4, 2.7, 1.35, ['#7cccd8', '#a4e4ec'], half=(3.2, 4, 3.4, 3)); [horn(s, [(d * 5.6, 7), (d * 6.6, 9.4)], .9, '#e8f4f8') for d in (-1, 1)]
@shape
def mail5(s, m): # 朽木
    cuirass(s, '#8a5c38', '#d8983c', mat='bark', chest=False, pad='#6a4028'); s.gem((0, -3.4, 1.2), 1.5, 4.6, '#ffb838'); s.tube([(-4.4, -2.6, 5.6), (-1.6, -3.9, 4), (-2.2, -3.9, 1), (-3.4, -3.2, -1)], [.7, .6, .5, .2], '#5c3820', 'wood', 8); s.tube([(4.4, -2.6, 5), (1.8, -3.9, 3.4), (2.4, -3.8, .4)], [.7, .6, .2], '#5c3820', 'wood', 8); [horn(s, [(d * 6, 6.6), (d * 7.4, 8.4), (d * 7., 10.4)], .8, '#8a5c38', '#c8955a') for d in (-1, 1)]; leaf(s, (-6.6, 5.6), 40, 3.6, 1.3, LEAF, y=-2.8); leaf(s, (6, 5), 150, 3.4, 1.2, GREEN, y=-2.8)
@shape
def mail6(s, m): # 紅爪
    cuirass(s, '#c83c2c', '#f0b050', pad='#a82c28'); [horn(s, [(d * (5 + k * 1.3), 7.2 - k * .7), (d * (6.2 + k * 1.8), 9.6 - k)], .95, '#fff0d8', '#ffffff') for d in (-1, 1) for k in (0, 1)]; [s.tube([(x + .8, -3.9, 5.4), (x, -4.2, 3), (x - 1., -3.9, .6)], [.12, .5, .12], '#ffd070', 'glow', 6, 3) for x in (-1.6, .2, 2)]
@shape
def mail7(s, m): cuirass(s, '#3c50a0', '#d8e0f8', pad='#2c3c80', tm='steel', chest=False); crescent(s, (.2, 2.6), 2.5, 1.1, GILT, 60, 300, y=-3.9, mat='glow', cols=('#fff6d0', '#ffe898', '#f0cc68', '#fff6d0')); [crescent(s, (d * 6.2, 6.6), 2.6, .8, GILT, 20, 160, y=-.6) for d in (-1, 1)]
@shape
def mail8(s, m): cuirass(s, '#74809a', '#c8a058', mat='stone', pad='#5c667c', chest=False, pr=3.2); [rune(s, (x, z), r, '#58ecdc', k, -4.) for k, (x, z, r) in enumerate(((0, 3, 1.7), (-3, 1.2, .9), (3, 1.2, .9)))]; [s.ball((d * 6.2, -2.8, 5.6), .8, '#58ecdc', 'glow', 10) for d in (-1, 1)]
@shape
def mail9(s, m): # 白亜
    [wing(s, (d * 6, 6), 90 - d * 40, 5.6, '#ffffff', 3, d, y=1.6, w=1.5, step=30) for d in (-1, 1)]; cuirass(s, '#f0ead8', '#e8b84a', mat='bone', skirt='#dcd4bc'); s.gem((0, -3.8, 2.2), 1.2, 3.4, '#6ce0a0'); [leaf(s, (d * .6, 1.6), 90 - d * 66, 3.4, 1., LEAF, y=-4) for d in (-1, 1)]
@shape
def mail10(s, m): # 晶鱗
    cuirass(s, '#6cacf0', '#e8b84a', mat='gem', chest=False, pad='#4c84d0'); scales(s, 4.9, 4, 2.7, 1.35, ['#a8d8ff', '#dcf4ff'], half=(3.2, 4, 3.4, 3), mat='gem'); [s.gem((d * (5.4 + k * 1.6), 0, 6.4 - k * .6), .9, 3.8 - k * .8, '#e8f8ff', (d * (.3 + k * .4), 0, 1)) for d in (-1, 1) for k in (0, 1)]
for i in range(10): item(f'mail{i + 1}', eval(f'mail{i + 1}'), NONE, tilt=0)
@shape
def verdure(s, m): cuirass(s, '#7c8478', '#8a6a40', mat='stone', pad='#6c7468', tm='wood', chest=False, pr=3.2); [s.clump(p, r, 26, 1.6, ['#3c7838', '#5ca048', '#98d060'], shell=.6) for p, r in (((-6, -1, 6.4), (3, 2, 1.8)), ((6, -1, 6.4), (3, 2, 1.8)), ((0, -3., 0), (3.4, 1., 1.4)))]; [s.ball((x + math.cos(a) * 1., -3.6, z + math.sin(a) * 1.), .7, '#ffffff', 'cloth', 8) for x, z in ((6, 7),) for a in np.linspace(0, 5.03, 5)]; s.ball((6, -4.2, 7), .7, '#ffd84a', 'glow', 8)
item('verdure', verdure, NONE, tilt=0)

# ---- 軽装の頭 ----
def ears(s, x, z, r, c, inner=None): [(s.ball((d * x, 0, z), r, c, 'fur', 14), inner and s.ball((d * x, -r * .7, z), r * .55, inner, 'fur', 10)) for d in (-1, 1)]
def brim(s, z, rx, ry, col, mat='cloth', tilt=0): s.tube([(rx * math.cos(a), ry * math.sin(a), z + tilt * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 21)], 1.1, col, mat, 10, 1)
def circlet(s, c, z=-4, rx=7, ry=4.6, r=1., mat='gold', gems=(), droop=1.4): # 正面が下がった冠の輪
    s.tube([(rx * math.cos(a), ry * math.sin(a), z + droop * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 25)], r, c, mat, 10, 1); [s.ball((rx * math.cos(a), ry * math.sin(a) - r * .8, z + droop * math.sin(a)), r * .85, g, 'gem', 10) for a, g in ((math.radians(q), g) for q, g in gems)]
@shape
def cap2(s, m): # 毛皮
    c = Clay(.3, .8); c.ball((0, 0, 1.4), (6.4, 5.6, 5.8), '#a8683c', mat='leather'); c.ball((0, 0, -5), (9, 9, 4), '#a8683c', cut=True); s.clay(c); s.tube([(0, -1.2, 7.4), (0, -5.4, 4), (0, -5.8, -.6)], .3, '#6a4028', 'dark', 6); fur(s, -1.4, 6.6, 5.6, 2., ['#f4e8d0', '#e4d4b4'], 9); s.ball((0, 0, 7.4), 1.9, '#f4e8d0', 'cloth', 12)
    for d in (-1, 1): [s.ball((d * 6.3, -1, z), r, '#f4e8d0' if k % 2 else '#e4d4b4', 'cloth', 10) for k, (z, r) in enumerate(((-3.2, 1.9), (-5.2, 1.8), (-7, 1.5)))]
@shape
def cap3(s, m): # 花編みの冠
    s.tube([(6.4 * math.cos(a), 5 * math.sin(a), -.6 + 3.4 * math.sin(a + math.pi) * -1) for a in np.linspace(0, 2 * math.pi, 25)], 1., '#6a8c3c', 'wood', 8, 1)
    for k, a in enumerate(np.radians((270, 225, 315, 182, 358, 130, 50, 90))):
        x, y, z = 6.4 * math.cos(a), 5 * math.sin(a), -.6 + 3.4 * math.sin(a); r = 1.15 if k < 5 else .85; col = ('#ff9cc0', '#fff4f8', '#ffb0d0')[k % 3]; [s.ball((x + math.cos(q) * r * 1.25, y - 1.2, z + math.sin(q) * r * 1.25), r, col, 'cloth', 10, (1, .6, 1)) for q in np.linspace(.3, 5.3, 5)]; s.ball((x, y - 2.1, z), r * .8, '#ffd84a', 'glow', 8)
    [leaf(s, (x, z), d, 3.8, 1.3, LEAF if x < 0 else GREEN, y=-3.4) for x, z, d in ((-5, -3.6, 215), (5, -3.6, -35), (-7, 1.4, 150), (7, 1.4, 30), (-2, -4.6, 250), (2.2, -4.6, -70))]
@shape
def cap4(s, m): # 水蛙
    c = Clay(.3, 1.); c.ball((0, 0, 0), (7.2, 5.6, 6.6), '#6cbc4c', mat='slime'); [c.ball((d * 4.4, -1, 6), 2.5, '#6cbc4c', mat='slime') for d in (-1, 1)]; c.ball((0, 0, -9), (10, 9, 4), '#6cbc4c', cut=True); s.clay(c); [(s.ball((d * 4.4, -2.8, 6.3), 1.6, '#ffe050', 'glow', 12), s.ball((d * 4.4, -4.2, 6.3), .7, DARK, 'dark', 10, (1.6, .5, .8))) for d in (-1, 1)]
    s.ball((0, -4.6, -2.4), 4., '#2c3c34', 'dark', 18, (1.05, .4, .95)); s.tube([(4.4 * math.cos(a), -5.2, -2.4 + 4.1 * math.sin(a)) for a in np.linspace(-.35, math.pi + .35, 15)], .75, '#a4e078', 'slime', 8, 1); [s.ball((x, -5.4, z), .7, '#4c9a3c', 'slime', 8) for x, z in ((-5.4, 2.4), (5.6, 1.4), (1.2, 4.6))]; [s.ball((d * 1., -6., 3), .35, '#2c5c34', 'dark', 6) for d in (-1, 1)]
@shape
def cap5(s, m): # 薄翅の飾り帽
    [edge_blade(s, [(d * 2.4, 1), (d * (6 + k), 4 + k * 3), (d * (7.6 - k * 1.8), 8.6 + k * 1.4)], [.8, 2.1, 0], .3, m, y=.6 + k, cols=('#e8fbff', '#a8e0f4', '#80c4e4', '#e8fbff')) for d in (-1, 1) for k in (0, 1)]; c = Clay(.3, .8); c.ball((0, 0, -1), (5.4, 5, 4.8), '#e8a040', mat='cloth'); c.ball((0, 0, -7), (8, 8, 3.6), '#e8a040', cut=True); s.clay(c); s.tube([(6.6 * math.cos(a), 5.8 * math.sin(a), -3.6) for a in np.linspace(0, 2 * math.pi, 21)], 1.2, '#fff0c8', 'cloth', 10, 1); s.gem((0, -5.2, -1.6), 1.2, 3.2, '#5cc8e8'); [s.tube([(d * 1, -2, 3.4), (d * 2, -2.4, 6), (d * 3.4, -2.4, 7)], .3, '#8a5434', 'wood', 6) for d in (-1, 1)]
@shape
def cap6(s, m): circlet(s, GOLD, -3.6, 6.8, 4.6, .9); [maple(s, (x, z), r, c, y=y, d=d) for x, z, r, c, y, d in ((-3.6, -.6, 3.4, '#e8582c', -4.4, 118), (3.8, .2, 3.6, '#f08030', -4.2, 66), (0, 3.4, 3.8, '#d83c28', -3.6, 90), (0, -3.2, 2.6, '#ffc050', -6, 90))]; [s.ball((x, -5.6, z), .9, '#e0303c', 'gem', 10) for x, z in ((-2, -4.6), (2, -4.8), (0, -6.2))]
@shape
def cap7(s, m): # 夜梟
    c = Clay(.3, .9); c.ball((0, 0, .6), (6.8, 5.6, 6), '#3c4c94', mat='fur'); [c.rod((d * 3.6, 0, 4.4), (d * 6, 0, 9), 1.8, .5, '#3c4c94', mat='fur') for d in (-1, 1)]; c.ball((0, 0, -8), (10, 9, 4), '#3c4c94', cut=True); s.clay(c)
    for d in (-1, 1): s.ball((d * 2.8, -4.6, 1.4), 2.6, '#8c9ce0', 'fur', 16, (1, .5, 1)); s.ball((d * 2.7, -5.6, 1.4), 1.7, '#ffd84a', 'glow', 14, (1, .5, 1)); s.ball((d * 2.6, -6.6, 1.4), .8, DARK, 'dark', 10, (1, .5, 1))
    s.lathe([(1., 0), (.7, -1.4), (0, -2.8)], '#f0a030', 'horn', (0, -6., .8), n=10); [edge_blade(s, [(x, -2), (x, -4.4), (x * 1.06, -7)], [1., 1.3, 0], .3, NONE, y=-4.8 + abs(x) * .3, cols=('#8c9ce0', '#6478c8', '#5064b0', '#8c9ce0')) for x in (-5.4, -2.7, 0, 2.7, 5.4)]
@shape
def cap8(s, m): circlet(s, '#7a8298', -3.8, 7, 4.8, 1.1, 'metal', [(270, '#6cf0dc'), (225, '#6cf0dc'), (315, '#6cf0dc')]); [flame(s, (x, z), r, y, ('#28a8a8', '#5ce8d8', '#eafffa')) for x, z, r, y in ((-5.6, .4, 2.2, -2.4), (5.6, .4, 2.2, -2.4), (-2.9, 1.2, 2.7, -3.8), (2.9, 1.2, 2.7, -3.8), (0, 2., 3.4, -5))]
@shape
def cap9(s, m): circlet(s, GOLD, -4, 6.8, 4.6, 1.1); [leaf(s, (math.sin(math.radians(a)) * 2.6, -4.4), 90 - a, L, 1.5, c, y=-4.4 - .1 * k) for k, (a, L, c) in enumerate(((-72, 7.4, '#4fae5c'), (72, 7.4, '#4fae5c'), (-48, 9, '#ffffff'), (48, 9, '#ffffff'), (-24, 10.6, '#7cd068'), (24, 10.6, '#7cd068'), (0, 12, '#ffffff')))]; s.gem((0, -6.4, -6.8), 1.3, 4., '#58b8f8')
@shape
def cap10(s, m): circlet(s, '#e8b84a', -4.2, 7, 4.8, 1.1, 'gold', [(228, '#ffffff'), (312, '#ffffff')]); [s.gem((x, -4.4 + abs(x) * .42, -4.6), 1.25, h, c, (x * .05, 0, 1)) for x, h, c in ((0, 13, '#a8dcff'), (-2.6, 10, '#6cb0f4'), (2.6, 10, '#6cb0f4'), (-4.9, 7.4, '#a8dcff'), (4.9, 7.4, '#a8dcff'), (-6.6, 5, '#6cb0f4'), (6.6, 5, '#6cb0f4'))]; s.ball((0, -6.2, -5.6), 1.2, '#ff78b0', 'gem', 12)
for i in range(1, 10): item(f'cap{i + 1}', eval(f'cap{i + 1}'), NONE, tilt=0, pitch=8)
def facemask(s, c, mat, eye, slit=1.):
    q = Clay(.28, .8); q.ball((0, 0, .6), (5.8, 3.4, 7.4), c, mat=mat); q.ball((0, 3.4, 0), (9, 3.4, 11), c, cut=True); q.ball((0, -3.2, -.2), (.95, 1.4, 2.6), c, mat=mat); [q.ball((d * 2.5, -3.6, 1.6), (1.9, 1.4, slit), DARK, cut=True) for d in (-1, 1)]; s.clay(q); [s.ball((d * 2.5, -2.4, 1.6), 1.3, DARK, 'dark', 12, (1.35, .6, .7 * slit)) for d in (-1, 1)]; [s.ball((d * 2.5, -3.3, 1.6), .42, eye, 'glow', 8) for d in (-1, 1)]; s.tube([(-1.5, -3.2, -4), (0, -3.6, -4.3), (1.5, -3.2, -4)], .35, DARK, 'dark', 6, 3)
@shape
def pure(s, m): facemask(s, '#e8dcc4', 'bone', '#58c8f0'); s.gem((0, -4, 3.8), 1., 3.2, '#4cc0f0'); [s.tube([(d * 3.4, -3.2, -.4), (d * 3.8, -2.8, -2.6), (d * 3., -2.8, -4.4)], .35, '#58a8c8', 'dark', 6) for d in (-1, 1)]; [leaf(s, (d * 3.4, 6), 90 - d * 42, 4, 1.3, LEAF, y=-1.4) for d in (-1, 1)]
@shape
def sage(s, m): ringx(s, (-1, 1.4), 5.8, 1.1, GOLD, 'gold'); disc(s, (-1, 1.4), 5.4, '#7c5cd0', .2, 'gem', 26); star(s, (-1, 1.4), 2.6, '#ffe890', y=-1.2); s.tube([(-4.4, -1., 3.4), (-2.6, -1.1, 5.4)], .5, '#e8dcff', 'glow', 6, 2); chain(s, [(4.6, -1.6), (6.8, -3.4), (5.4, -6), (7.4, -8.6)], .55, GOLD); s.gem((7.4, -.6, -12), .9, 3.2, '#b48af0')
item('pure', pure, NONE, tilt=0); item('sage', sage, NONE, tilt=0)

# ---- 重装の頭 ----
def helmet(s, c, trim, mat='metal', tm='gold', slit='T', nose=True, crest=None, glow=None):
    """面頬のある兜"""
    q = Clay(.3, .6); q.ball((0, 0, 2), (6.6, 6, 6.4), c, mat=mat); [q.ball((d * 3.1, -.4, -3.2), (3.6, 5.4, 5), c, mat=mat) for d in (-1, 1)]; q.ball((0, -5, -8.4), (2.2, 4, 4.4), c, cut=True); q.ball((0, 0, -12), (10, 10, 5), c, cut=True); s.clay(q)
    [s.slab([(d * .9, -6.3, -1.1), (d * 4.9, -4.9, -.3), (d * 4.9, -4.9, 1.3), (d * .9, -6.3, .7)][::d], .3, DARK, 'dark') for d in (-1, 1)]; s.slab([(-1., -6.3, -6.2), (1., -6.3, -6.2), (1., -6.4, .6), (-1., -6.4, .6)], .25, DARK, 'dark'); [s.ball((d * 2.7, -6., .1), .6, glow, 'glow', 8) for d in (-1, 1) if glow]
    s.tube([(6.7 * math.cos(a), 6.1 * math.sin(a), 2.4) for a in np.radians(np.linspace(180, 360, 15))], .85, trim, tm, 8, 1); nose and s.tube([(0, -6.7, 2.6), (0, -7.1, .4), (0, -6.9, -2.2)], [1., .85, .5], trim, tm, 8, 3); s.tube([(0, 0, 8.6), (0, -4, 7), (0, -6.2, 2.6)], .8, trim, tm, 8, 4)
@shape
def helm1(s, m): helmet(s, '#a8683c', '#b8c4d4', 'leather', 'steel'); [s.ball((x, -4.8 + abs(x) * .14, z), .6, '#b8c4d4', 'steel', 8) for x, z in ((-4.4, 4.6), (4.4, 4.6), (-3.6, -4), (3.6, -4))]
@shape
def helm2(s, m): # 石面
    q = Clay(.3, .5); q.box((0, 0, .6), (6., 4.6, 7.4), '#8a92a0', 2.2, mat='stone'); q.box((0, -4.6, 3), (4.8, 1.2, .9), '#a4acb8', .4, mat='stone'); q.box((0, -4.8, -.4), (1.1, 1.4, 3), '#a4acb8', .4, mat='stone'); s.clay(q); [(s.slab([(d * 1.5, -5.1, .4), (d * 4.4, -4.9, .4), (d * 4.4, -4.9, 2), (d * 1.5, -5.1, 1.6)][::d], .3, DARK, 'dark'), s.ball((d * 2.8, -5.5, 1.1), .6, '#68e0a0', 'glow', 8)) for d in (-1, 1)]; s.slab([(-2.4, -5., -5.2), (2.4, -5., -5.2), (2.2, -5., -4.2), (-2.2, -5., -4.2)], .3, DARK, 'dark'); s.clump((-4.4, -2.6, 6.6), (2.4, 2, 1.2), 16, 1.5, ['#4a8038', '#74b04c', '#a4d468'])
@shape
def helm3(s, m): helmet(s, '#3cb480', GOLD, 'gem'); s.tube([(0, 0, 8.4), (1.6, 0, 11), (5, 0, 10.6), (7.6, 0, 7)], [1., 1.7, 1.7, .5], ['#e0483c', '#ff8a60'], 'hair', 10); s.gem((0, -6.6, 3.2), 1., 3., '#ffd060')
@shape
def helm4(s, m): helmet(s, '#6cb4c4', '#e4eef4', 'steel', 'steel', glow='#a8f4f0'); [edge_blade(s, [(d * 5.4, 2.4), (d * 8.4, 4.6), (d * 7.6, 9.6)], [1.2, 1.7, 0], .5, SUBSTANCE['mist']) for d in (-1, 1)]; drop(s, (0, 3.4), 1.1, '#58b8e8', -6.6)
def horns(s, x, z, col, tip='#e8d8b0', k=1., branch=True, r=1.):
    for d in (-1, 1): s.tube([(d * x, 0, z), (d * (x + 2.6 * k), 0, z + 1.6 * k), (d * (x + 3. * k), 0, z + 5 * k)], [r, r * .8, r * .25], [col, col, tip], 'horn', 8); branch and [s.tube([(d * (x + q * k), 0, z + w * k), (d * (x + (q - 1.4) * k), 0, z + (w + 3) * k)], [r * .7, r * .2], [col, tip], 'horn', 8, 3) for q, w in ((1.6, 1.2), (2.9, 2.4))]
@shape
def helm5(s, m): helmet(s, '#8a5c38', '#d8983c', 'bark', glow='#ffc040'); horns(s, 4.6, 5.4, '#7a5030', '#d8b080'); leaf(s, (-4.6, 5), 200, 3.6, 1.3, LEAF, y=-3.4); leaf(s, (4.8, 5), -20, 3.6, 1.3, GREEN, y=-3.4)
@shape
def helm6(s, m): # 紅爪熊
    c = Clay(.3, 1.); c.ball((0, 0, 1.4), (6.8, 5.8, 6.2), '#c8442c', mat='fur'); c.ball((0, -4.4, -.8), (3.2, 2.8, 2.4), '#e88850', mat='fur', k=.6); c.ball((0, 0, -9), (10, 9, 4.4), '#c8442c', cut=True); s.clay(c); ears(s, 5.2, 6.6, 2.2, '#c8442c', '#7a2828'); [s.ball((d * 2.9, -5.2, 2.4), .95, '#ffd84a', 'glow', 10) for d in (-1, 1)]; [s.ball((d * 2.8, -6., 2.3), .4, DARK, 'dark', 8) for d in (-1, 1)]; [s.tube([(d * 1.6, -5.8, 3.8), (d * 4.4, -4.8, 4.8)], .5, '#7a2828', 'fur', 6, 2) for d in (-1, 1)]; s.ball((0, -7.1, .4), 1.1, DARK, 'dark', 10, (1.2, .7, .8))
    s.ball((0, -3.6, -4.4), 4., DARK, 'dark', 16, (1.1, .5, .6)); [s.lathe([(.85, 0), (0, -2.8)], '#fff4dc', 'bone', (x, -5.8, -2.2), n=8) for x in (-3, -1.2, 1.2, 3)]; [s.lathe([(.7, 0), (0, 2)], '#fff4dc', 'bone', (x, -5.2, -6.4), n=8) for x in (-2, 0, 2)]
@shape
def helm7(s, m): helmet(s, '#3c50a0', '#d8e0f8', 'metal', 'steel', glow='#fff0b0'); crescent(s, (0, 9.4), 4.4, 1.3, GILT, 195, 345, y=-7.2)
@shape
def helm8(s, m): helmet(s, '#74809a', '#c8a058', 'stone', glow='#58ecdc'); rune(s, (-3.6, 5), 1.1, '#58ecdc', 0, -4.8); rune(s, (3.6, 5), 1.1, '#58ecdc', 1, -4.8); q = Clay(.3, .3); q.box((0, 0, 9.4), (1.3, 3.4, 1.8), '#8c98b0', .4, mat='stone'); s.clay(q)
@shape
def helm9(s, m): helmet(s, '#f0ead8', GOLD, 'bone', glow='#6ce0a0'); horns(s, 4.4, 5.6, '#e8dcc0', '#ffffff', 1.05); s.gem((0, -6.6, 3), 1.1, 3.2, '#6ce0a0'); [leaf(s, (d * .6, 7.4), 90 - d * 50, 4., 1.3, LEAF, y=-3.4) for d in (-1, 1)]
@shape
def helm10(s, m): helmet(s, '#6cacf0', GOLD, 'gem', glow='#ffd060'); [s.gem((x, -.6, 6.8 - abs(x) * .3), 1.1, h, '#c8ecff', (x * .14, 0, 1)) for x, h in ((0, 5.6), (-2.4, 4.6), (2.4, 4.6))]; [horn(s, [(d * 5.4, 4), (d * 9, 4.4), (d * 10, 8), (d * 8.8, 10.6)], 1.6, '#4c8a58') for d in (-1, 1)]
for i in range(10): item(f'helm{i + 1}', eval(f'helm{i + 1}'), NONE, tilt=0)
@shape
def riches(s, m): helmet(s, '#f0b83c', '#fff0a8', 'gold', 'gold', glow='#ff5a4c'); s.gem((0, -6.8, 3), 1.3, 3.6, '#e8404c'); [s.gem((d * 4.4, -4.6, 4), .85, 2.2, c) for d, c in ((-1, '#58c8f0'), (1, '#6ce0a0'))]; [flat(s, (x, -3.4, 8.2), [(-1.3, -1.6), (1.3, -1.6), (0, h)], '#fff0a8', 'gold', .5) for x, h in ((-3.4, 1.8), (0, 3), (3.4, 1.8))]
item('riches', riches, NONE, tilt=0)
