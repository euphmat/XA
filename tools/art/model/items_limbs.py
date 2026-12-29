# 腕と足の防具の絵。素材（LOOKS）ごとに、色と飾りの特徴を変える
import math
import numpy as np
from kit3 import *
from item import shape, item, Clay, Sub, SUBSTANCE
from gear_parts import *
from items_armor import GOLD, SILVER, LEAF, GREEN, RED, DARK, GILT, NONE, dk, lt

# ---- 手袋。手の甲を正面に向け、指を上にした左手 ----
def hand(s, c, cuff, mat='cloth', trim=None, flare=1., tips=None, z0=-8, cm='cloth', plates=None, trimm='gold'):
    q = Clay(.28, .7); q.ball((0, 0, -.6), (4.2, 2.2, 4.1), c, mat=mat)
    for x, z, x2, r in ((-3, 5.8, -5.1, 1.05), (-1.2, 7.8, -1.9, 1.15), (1., 7.8, 1.3, 1.15), (2.9, 5.8, 4.5, 1.05)): q.rod((x * .9, 0, 1.4), (x2, -.2, z), r * 1.08, r, c, k=.3, mat=mat); tips and q.ball((x2, -.3, z + .1), r * 1.12, tips, mat=mat, k=.1)
    q.limb([(3, -.2, -2.4), (6, -.4, -1.4), (7.6, -.5, 1.2)], [1.6, 1.4, 1.1], c, mat=mat); s.clay(q)
    shell(s, [(3.3, -3.6, cuff), (3.7, -5, cuff), (4.6 * flare, z0, cuff), (4.2 * flare, z0, dk(cuff)), (0, z0 + .4, DARK)], .62, mat=cm); trim and girdle(s, -3.9, 3.55, 2.3, .75, trim, trimm)
@shape
def glove1(s, m): hand(s, '#e0c498', '#c8a070', trim='#a8683c', trimm='leather'); [s.tube([(x, -2.6, -1.8 + k), (x + 1.2, -2.7, -.6 - k * .0 + (0 if k == 0 else -.6))], .35, RED, 'cloth', 6, 2) for x, k in ((-1.2, 0), (.2, 0))]; s.tube([(-1.4, -2.6, .6), (1.4, -2.6, -1.8)], .4, RED, 'cloth', 6, 2); s.tube([(1.4, -2.6, .6), (-1.4, -2.6, -1.8)], .4, RED, 'cloth', 6, 2)
@shape
def glove2(s, m): hand(s, '#6ca044', '#4c7c34', mat='fur'); fur(s, -4.4, 3.9, 2.6, 1.7, ['#f0e4c4', '#d8c8a0'], 7); leaf(s, (-1.4, -1.6), 54, 4.2, 1.6, LEAF, y=-2.7)
@shape
def glove3(s, m): hand(s, '#8458c0', '#6440a0', trim=GOLD); star(s, (0, -.4), 2.2, '#ffe890', y=-2.8); star(s, (-2.2, 2.4), .9, '#e8d0ff', y=-2.4); star(s, (2.3, 2.), .9, '#e8d0ff', y=-2.4)
@shape
def glove4(s, m): hand(s, '#58b8cc', '#e8f8f8', trim='#3880b0', trimm='cloth'); [s.tube([(x, -2.6, z + .55 * math.sin(x * 2.1)) for x in np.linspace(-2.4, 2.4, 11)], .36, '#e8ffff', 'cloth', 6, 1) for z in (.6, -1.2)]; s.ball((0, -3.4, -4), 1.1, '#ff9cc0', 'gem', 10)
@shape
def glove5(s, m): hand(s, '#f0a834', '#c8742c', trim='#fff0c8', trimm='cloth'); [flat(s, (x, -2.7, z), [(math.cos(a) * 1.25, math.sin(a) * 1.25) for a in np.linspace(math.pi / 6, math.pi * 13 / 6, 6, endpoint=False)][::-1], '#ffe08a', 'cloth', .3, .25, .75) for x, z in ((-1.3, -.2), (1.3, -.2), (0, -2.2))]
@shape
def glove6(s, m): hand(s, '#d8482c', '#8a2c34', trim=GOLD, mat='leather', cm='leather'); maple(s, (0, -.4), 2.8, '#ffc050', y=-2.6)
@shape
def glove7(s, m): hand(s, '#4454a0', '#303c7c', trim='#fff0b0'); crescent(s, (.2, -.4), 1.9, .85, GILT, 60, 300, y=-2.7, mat='glow', cols=('#fff6d0', '#ffe898', '#f0cc68', '#fff6d0')); [edge_blade(s, [(x, -5), (x * 1.08, -7), (x * 1.12, -9.4)], [.9, 1.15, 0], .3, NONE, y=-3.2, cols=('#a8b4f0', '#7484d0', '#5868b8', '#a8b4f0')) for x in (-3, -1, 1, 3)]
@shape
def glove8(s, m): hand(s, '#504860', '#383044', trim='#6cf0dc', trimm='glow'); flame(s, (0, -.8), 2.2, -2.6, ('#28a8a8', '#5ce8d8', '#eafffa'))
@shape
def glove9(s, m): [wing(s, (d * 3, -5.4), 90 - d * 44, 5.6, '#ffffff', 3, d, y=1.6, w=1.4, step=30) for d in (-1,)]; hand(s, '#f4eedc', '#e4dcc4', trim=GOLD); s.gem((0, -2.8, -2), 1.1, 3.4, '#6ce0a0')
@shape
def glove10(s, m): hand(s, '#c0e0fa', '#8cbcf0', trim='#ffffff', trimm='steel'); s.gem((0, -2.8, -2.2), 1.2, 3.8, '#5c9cf0'); [s.gem((x, -2.6, -4.4), .85, 2.8, '#e8f8ff', (x * .12, 0, -1)) for x in (-3, -1, 1, 3)]
for i in range(10): item(f'glove{i + 1}', eval(f'glove{i + 1}'), NONE, tilt=-6)

# ---- 籠手。指まで装甲で覆い、手首が広がる ----
def gauntlet(s, c, trim, mat='metal', tm='gold', cuff=None, knuckle=None, spikes=None):
    cuff = cuff or c; q = Clay(.28, .45); q.ball((0, 0, 1.6), (4.6, 2.8, 3.4), c, mat=mat)
    for x in (-3.1, -1.05, 1.05, 3.1): q.rod((x, -.4, 3.6), (x * 1.04, -1., 6.8), 1.35, 1.25, c, k=.15, mat=mat); q.ball((x * 1.04, -1.2, 7), 1.3, lt(c, .12), mat=mat, k=.1)
    q.limb([(3.6, -.6, .2), (6., -1.4, 2.2), (5.8, -2.2, 4.8)], [1.6, 1.5, 1.2], c, mat=mat); s.clay(q)
    for k, x in enumerate((-3.1, -1.05, 1.05, 3.1)): s.ball((x, -2.7, 3.8), 1.05, knuckle or trim, tm, 10); spikes and horn(s, [(x, 6.6, -1.6), (x * 1.1, 8.6, -2), (x * 1.15, 10.4, -1.6)], .85, spikes, '#ffffff')
    shell(s, [(3.7, -.6, c), (4., -2.4, c), (3.9, -2.6, cuff), (4.8, -5, cuff), (6.2, -8.8, cuff), (5.6, -8.8, dk(cuff)), (0, -8.2, DARK)], .62, mat=mat); girdle(s, -2.4, 4.15, 2.65, .8, trim, tm); girdle(s, -8.5, 6.2, 3.9, .75, trim, tm)
@shape
def gaunt1(s, m): gauntlet(s, '#a8683c', '#c4ccd8', 'leather', 'steel'); [s.tube([(-1.2, -4, z), (1.2, -4, z - .5)], .32, '#f0dcb0', 'cloth', 6, 2) for z in (-4.2, -6)]
@shape
def gaunt2(s, m): gauntlet(s, '#3ca878', '#ead6a8', 'shell', 'bone', spikes='#ead6a8'); [girdle(s, z, w, w * .64, .5, '#a8f0c8', 'shell', 205, 335, droop=1) for z, w in ((-4, 4.7), (-6, 5.4))]
@shape
def gaunt3(s, m): gauntlet(s, '#38b088', GOLD, 'gem'); s.gem((0, -3.8, -7.4), 1.3, 4., '#ffd060')
@shape
def gaunt4(s, m): gauntlet(s, '#7cb8c8', '#e8f0f8', 'steel', 'steel'); drop(s, (0, -6), 1.4, '#58b8e8', -4.); [edge_blade(s, [(-4.6, -4.4), (-7.4, -3), (-8.6, .6)], [.6, 1.5, 0], .4, SUBSTANCE['mist'])]
@shape
def gaunt5(s, m): gauntlet(s, '#8a5c38', '#d8983c', 'bark'); s.gem((0, -3.9, -7), 1.2, 3.6, '#ffb838'); leaf(s, (-4.4, -5), 140, 4, 1.4, LEAF, y=-2.4); horn(s, [(4.8, -5), (7.4, -4), (7.8, -1.4)], .9, '#7a5030', '#d8b080')
@shape
def gaunt6(s, m): gauntlet(s, '#cc402c', GOLD, 'metal', spikes='#fff0d8'); [s.tube([(x + .6, -4.2, -4), (x, -4.6, -5.6), (x - .7, -4.6, -7.4)], [.12, .5, .12], '#ffd070', 'glow', 6, 3) for x in (-1.6, 0, 1.6)]
@shape
def gaunt7(s, m): gauntlet(s, '#3c50a0', '#d8e0f8', 'metal', 'steel'); crescent(s, (.2, -5.6), 1.7, .8, GILT, 60, 300, y=-4.2, mat='glow', cols=('#fff6d0', '#ffe898', '#f0cc68', '#fff6d0'))
@shape
def gaunt8(s, m): gauntlet(s, '#74809a', '#c8a058', 'stone', knuckle='#58ecdc'); rune(s, (0, -5.6), 1.4, '#58ecdc', 1, -4.2)
@shape
def gaunt9(s, m): [wing(s, (-4.4, -5.4), 134, 5.4, '#ffffff', 3, -1, y=1., w=1.5, step=30)]; gauntlet(s, '#f0ead8', GOLD, 'bone'); s.gem((0, -3.9, -7), 1.1, 3.4, '#6ce0a0')
@shape
def gaunt10(s, m): gauntlet(s, '#6cacf0', GOLD, 'gem'); [s.gem((x, -3.8, -7.4 + abs(x) * .3), .95, 3.4 - abs(x) * .3, '#e8f8ff', (x * .1, 0, 1)) for x in (-2, 0, 2)]; [s.gem((-5.2, -1, -6 + k * 2), .8, 3, '#c8ecff', (-1, 0, .5)) for k in (0, 1)]
for i in range(10): item(f'gaunt{i + 1}', eval(f'gaunt{i + 1}'), NONE, tilt=-6)

# ---- 靴。つま先を左に向けた1足。奥の靴は暗くする ----
def boot(s, c, cuff, sole='#5c3828', mat='leather', trim=None, x=0, y=0, z=0, k=0, top=6.4, cm='cloth', tm='gold', toe=None):
    c, cuff = (dk(c, .22), dk(cuff, .22)) if k else (c, cuff); q = Clay(.28, 1.); q.limb([(x + 2.4, y, z + top), (x + 2.2, y, z + 1), (x + 1.8, y, z - 3)], [2.9, 2.5, 2.7], c, mat=mat); q.limb([(x + 2, y, z - 4), (x - 2.4, y, z - 4.4), (x - 5.6, y, z - 5)], [2.6, 2.35, 1.9], c, mat=mat); toe and q.ball((x - 5.4, y, z - 4.9), (2.4, 2.3, 2.), toe, mat=mat, k=.2); q.ball((x - 1, y, z - 9.4), (12, 6, 3.2), c, cut=True); s.clay(q)
    q = Clay(.3, .3); q.box((x - 1.6, y, z - 6.6), (6., 2.7, .75), sole, .5, mat='leather'); q.box((x + 2.8, y, z - 7.3), (1.7, 2.4, .7), sole, .3, mat='leather'); s.clay(q); shell(s, [(3., z + top - 1.2, cuff), (3.5, z + top - 1, cuff), (3.7, z + top + 1.4, cuff), (3.1, z + top + 1.4, dk(cuff)), (0, z + top + .8, DARK)], .85, mat=cm, c=(x + 2.4, y, 0))
    trim and girdle(s, z - 1.8, 2.75, 2.7, .65, trim, tm, c=(x + 1.9, y))
def boots(s, *a, **o): boot(s, *a, **{**o, 'x': 3.2, 'y': 5, 'z': 1.8, 'k': 1}); boot(s, *a, **{**o, 'x': -2.2, 'y': 0, 'z': -.6})
@shape
def shoes1(s, m): boots(s, '#d8b888', '#b08050', trim='#a8683c', tm='leather', top=4.4); [s.tube([(-3.4 + k * 1.3, -2.2, -2.9 + k * .7), (-2.2 + k * 1.3, -2.4, -3.8 + k * .7)], .32, RED, 'cloth', 6, 2) for k in (0, 1, 2)]
@shape
def shoes2(s, m): boots(s, '#6ca044', '#4c7c34', mat='fur', top=5.4); fur(s, 5.2, 3.5, 3, 1.6, ['#f0e4c4', '#d8c8a0'], 6, (.2, 0)); leaf(s, (-1.6, .2), 40, 3.8, 1.5, LEAF, y=-3)
@shape
def shoes3(s, m): boots(s, '#8458c0', '#f0c860', trim=GOLD); star(s, (0, 2.4), 1.7, '#ffe890', y=-3.2); star(s, (-6.4, -4.8), 1., '#e8d0ff', y=-2.6)
@shape
def shoes4(s, m): boots(s, '#58b8cc', '#e8f8f8', trim='#3880b0', tm='cloth', toe='#8cdce4'); drop(s, (0, 1.6), 1.2, '#c8f4ff', -3)
@shape
def shoes5(s, m): boots(s, '#f0a834', '#fff0c8', trim='#8a4c2c', tm='leather', toe='#c8742c'); [flat(s, (x, -3, z), [(math.cos(a) * 1.05, math.sin(a) * 1.05) for a in np.linspace(math.pi / 6, math.pi * 13 / 6, 6, endpoint=False)][::-1], '#ffe08a', 'cloth', .3, .25, .75) for x, z in ((-.9, 2.4), (1.1, 2.4), (.1, .7))]
@shape
def shoes6(s, m): boots(s, '#d8482c', '#f0b050', trim=GOLD); maple(s, (0, 2.2), 2.3, '#ffc050', y=-2.9)
@shape
def shoes7(s, m): boots(s, '#4454a0', '#5c6cc0', trim='#fff0b0'); [edge_blade(s, [(x, 6.4), (x * 1.05, 4.6), (x * 1.1, 2)], [.8, 1.1, 0], .3, NONE, y=-3.2, cols=('#a8b4f0', '#7484d0', '#5868b8', '#a8b4f0')) for x in (-2.4, -.4, 1.6)]; crescent(s, (-3.4, -3.6), 1.1, .55, GILT, 60, 300, y=-2.9, mat='glow', cols=('#fff6d0', '#ffe898', '#f0cc68', '#fff6d0'))
@shape
def shoes8(s, m): boots(s, '#504860', '#2ca8a0', trim='#6cf0dc', tm='glow'); flame(s, (0, 2), 1.8, -3, ('#28a8a8', '#5ce8d8', '#eafffa'))
@shape
def shoes9(s, m): boots(s, '#f4eedc', GOLD, trim=GOLD, cm='gold'); wing(s, (1.6, 1), 48, 7.4, '#ffffff', 4, 1, y=-3, w=1.5, step=24); s.gem((-.6, -3.4, -.2), .8, 2.2, '#6ce0a0')
@shape
def shoes10(s, m): boots(s, '#b8dcf8', '#ffffff', trim='#5c90d8', tm='cloth', sole='#5c80b0'); [s.gem((x, -2.6, 6), .8, 3.4 - abs(x) * .4, '#8cc4f8', (x * .14, 0, 1)) for x in (-2.4, 0, 2.2)]; s.gem((-.2, -3.2, 1), 1., 3., '#5c9cf0')
for i in range(10): item(f'shoes{i + 1}', eval(f'shoes{i + 1}'), NONE, tilt=0)

# ---- 脚甲。膝当てと脛当てのある1足 ----
def leg(s, c, trim, mat='metal', tm='gold', x=0, y=0, z=0, k=0, knee=None, emblem=None):
    knee = knee or c; f = (lambda q: dk(q, .24)) if k else (lambda q: q); c, knee, tr = f(c), f(knee), f(trim); shell(s, [(2.5, 7.6, c), (3.2, 5.6, c), (3., 1, c), (2.1, -4, c), (2.4, -5.4, c)], .85, mat=mat, c=(x + 1.6, y, z)); q = Clay(.28, .5)
    q.ball((x + 1.6, y - 1., z + 7.4), (3.4, 2.8, 2.7), knee, mat=mat); q.ball((x + 1.2, y, z - 5.8), (2.9, 2.6, 2.1), c, mat=mat, group=2); q.limb([(x, y, z - 6.2), (x - 3.4, y, z - 6.8), (x - 5.4, y, z - 7.1)], [2.3, 2., 1.1], c, mat=mat, group=2, k=.6); q.ball((x - 1, y, z - 11.4), (12, 6, 3.1), c, cut=True); s.clay(q)
    girdle(s, z + 5.2, 3.35, 2.9, .7, tr, tm, c=(x + 1.6, y)); girdle(s, z - 4.2, 2.6, 2.4, .65, tr, tm, c=(x + 1.6, y)); s.tube([(x + 3.6, y - 1.6, z - 8.2), (x - 1, y - 2.4, z - 8.2), (x - 6, y - 1, z - 8.2)], .6, tr, tm, 8, 3)
def legs(s, *a, **o): leg(s, *a, **{**o, 'x': 3.4, 'y': 6, 'z': 1.4, 'k': 1}); leg(s, *a, **{**o, 'x': -3, 'y': 0, 'z': -.4})
@shape
def greave1(s, m): legs(s, '#a8683c', '#c4ccd8', 'leather', 'steel'); [s.tube([(-2.4, -3, z), (-.4, -3, z - .5)], .32, '#f0dcb0', 'cloth', 6, 2) for z in (3, 1, -1)]
@shape
def greave2(s, m): legs(s, '#3ca878', '#ead6a8', 'shell', 'bone'); horn(s, [(-1.4, 7.4, -3.4), (-1.6, 9.4, -5), (-1.8, 11.6, -4.4)], 1.2, '#ead6a8'); [girdle(s, z, w, w * .85, .45, '#a8f0c8', 'shell', 205, 335, c=(-1.4, 0), droop=.8) for z, w in ((3, 3.2), (.8, 3), (-1.2, 2.7))]
@shape
def greave3(s, m): legs(s, '#38b088', GOLD, 'gem'); s.gem((-1.4, -3.9, 5.4), 1.1, 3.2, '#ffd060')
@shape
def greave4(s, m): legs(s, '#7cb8c8', '#e8f0f8', 'steel', 'steel'); drop(s, (-1.4, .6), 1.2, '#58b8e8', -3.2); edge_blade(s, [(1.4, 3.4), (4, 5), (4.4, 8.4)], [.6, 1.3, 0], .4, SUBSTANCE['mist'], y=-2)
@shape
def greave5(s, m): legs(s, '#8a5c38', '#d8983c', 'bark'); s.gem((-1.4, -3.9, 5.4), 1.1, 3.2, '#ffb838'); leaf(s, (-3.6, 3.6), 150, 3.6, 1.3, LEAF, y=-2.6); leaf(s, (.8, .6), 30, 3.2, 1.2, GREEN, y=-2.8)
@shape
def greave6(s, m): legs(s, '#cc402c', GOLD); [horn(s, [(-1.4 + d * 1.6, 8.4, -2.6), (-1.4 + d * 2.6, 10.4, -3), (-1.4 + d * 2.8, 12, -2.6)], .85, '#fff0d8', '#ffffff') for d in (-1, 0, 1)]; [s.tube([(x + .5, -3, 3.4), (x, -3.4, 1.4), (x - .5, -3, -.8)], [.12, .42, .12], '#ffd070', 'glow', 6, 3) for x in (-2.6, -1.3, 0)]
@shape
def greave7(s, m): legs(s, '#3c50a0', '#d8e0f8', tm='steel'); crescent(s, (-1.3, 1.6), 1.6, .8, GILT, 60, 300, y=-3.3, mat='glow', cols=('#fff6d0', '#ffe898', '#f0cc68', '#fff6d0'))
@shape
def greave8(s, m): legs(s, '#74809a', '#c8a058', 'stone'); rune(s, (-1.4, 1.2), 1.4, '#58ecdc', 0, -3.3); s.ball((-1.4, -4., 7.6), .8, '#58ecdc', 'glow', 10)
@shape
def greave9(s, m): legs(s, '#f0ead8', GOLD, 'bone'); wing(s, (.8, 5), 54, 6., '#ffffff', 3, 1, y=-2.6, w=1.4, step=28); s.gem((-1.4, -3.6, -.2), 1., 3., '#6ce0a0')
@shape
def greave10(s, m): legs(s, '#6cacf0', GOLD, 'gem'); [s.gem((-1.4 + d * 1.5, -2.6, 8.4 - abs(d) * .5), .85, 3.8 - abs(d), '#e8f8ff', (d * .3, -.2, 1)) for d in (-1, 0, 1)]; s.gem((-1.4, -3.4, -.4), 1., 3.2, '#c8ecff')
for i in range(10): item(f'greave{i + 1}', eval(f'greave{i + 1}'), NONE, tilt=0)
