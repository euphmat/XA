# 武器の絵。素材（LOOKS）ごとに、色と形の特徴を変える。素材の順は js/gear.js の LOOKS と同じ
import math
import numpy as np
from kit3 import *
from item import shape, item, blade, grip, Clay, Sub, SUBSTANCE
from gear_parts import *

G, SV = ('gold', '#e8b84a'), ('steel', '#c8d4e4')
SUBSTANCE.update(
    mist=Sub(('steel', '#7cc0d0'), ('steel', '#e0fbff'), SV, ('leather', '#34608c'), ('glow', '#a8f4f0')), amber=Sub(('gem', '#e89228'), ('gem', '#ffd880'), ('wood', '#8a5a34'), ('leather', '#5a3a28'), ('glow', '#ffd060')),
    maple=Sub(('steel', '#d8482c'), ('steel', '#ffb45c'), G, ('leather', '#5c2430'), ('glow', '#ffa040')), moon=Sub(('steel', '#4058a8'), ('steel', '#c4d8ff'), G, ('leather', '#2a2c58'), ('glow', '#fff0b0')),
    rune=Sub(('stone', '#7c8698'), ('stone', '#c2ccd8'), ('gold', '#c8a058'), ('leather', '#4a4458'), ('glow', '#58ecdc')), holy=Sub(('bone', '#ece6d4'), ('bone', '#ffffff'), G, ('leather', '#3c8a58'), ('glow', '#fff4a8')),
    prism=Sub(('gem', '#7cb8f0'), ('gem', '#e8f8ff'), ('horn', '#4c8a58'), ('leather', '#345a48'), ('glow', '#c8f0ff')))
GREEN, LEAF, RED = '#4fae5c', '#7cd068', '#e0483c'

def hilt(s, m, pommel=1.25, a=-3.4, b=1.8, r=.85, gem=None): grip(s, a, b, r, m); s.ball((0, 0, a - .8), pommel, m.trim[1], m.trim[0], 12); (gem and s.ball((0, -pommel * .7, a - .8), pommel * .55, gem, 'gem', 10))
def cross(s, m, w=4.2, curl=.8, r=1., gem='#e8505a', z=2.2, tips='ball'):
    s.tube([(-w, 0, z + curl * 1.8), (-w * .5, 0, z - .1), (0, 0, z), (w * .5, 0, z - .1), (w, 0, z + curl * 1.8)], [r * .6, r * .85, r * 1.2, r * .85, r * .6], m.trim[1], m.trim[0], 10, 5)
    if tips == 'ball': [s.ball((d * w, 0, z + curl * 1.8), r * .95, m.trim[1], m.trim[0], 10) for d in (-1, 1)]
    if gem: s.gem((0, -1.1, z - .9), .95, 2.3, gem)
def shaft(s, a, b, r, col, mat='wood', wrap=None, cap=None):
    s.tube([(0, 0, a), (0, 0, (a + b) / 2), (0, 0, b)], r, col, mat, 10, 4)
    if wrap: [s.lathe([(r * .9, 0), (r * 1.3, .3), (r * .9, .6)], wrap, 'leather', (0, 0, z), (.15, 0, 1), 12) for z in np.arange(-2.4, 2.2, .9)]
    if cap: s.lathe([(0, -.9), (r * 1.1, -.7), (r * 1.6, 0), (r * 1.1, .8)], cap, 'gold', (0, 0, a), n=12)

# ---- 剣 ----
@shape
def sword4(s, m): # 霧鋼。刀身の周囲を霧が巡る
    hilt(s, m, gem='#58c8e8'); cross(s, m, 4.6, 1.1, gem='#58c8e8'); edge_blade(s, [(0, 2.4), (.5, 8), (-.4, 14), (.2, 20.4)], [1.7, 1.75, 1.6, 0], .8, m)
    for a, b, c, w in ((-5.2, 4.6, 9.6, 1.05),): edge_blade(s, [(a, c - 1), (a * .3, c - 2.6), (b * .6, c - .6), (b, c + 2.6)], [0, w, w * .8, 0], .4, m, y=-1.5, cols=('#e8fffc', '#a8ece8', '#78ccd4', '#e8fffc'), mat='glow')
@shape
def sword5(s, m): # 琥珀。木の鍔と葉
    hilt(s, m); cross(s, m, 4.4, -.3, 1.15, '#ffd060'); edge_blade(s, [(0, 2.4), (0, 9), (0, 14.5), (0, 20)], [1.9, 2.1, 1.9, 0], .9, m); leaf(s, (-2.2, 2.6), 128, 5.6, 1.7, LEAF); leaf(s, (2.4, 1.8), -30, 4.4, 1.5, GREEN); [s.ball((x, -.9, z), .55, '#fff2b0', 'glow', 8) for x, z in ((.4, 7), (-.5, 11), (.3, 14.6))]
@shape
def sword6(s, m): # 紅葉
    hilt(s, m, gem='#ffb048'); cross(s, m, 3.6, .5, gem=None, tips=None); edge_blade(s, [(0, 2.4), (.7, 8), (.6, 14), (-1.4, 20.4)], [1.5, 2.1, 1.9, 0], .8, m); maple(s, (0, 2.4), 4.6, '#f0702c', d=90); maple(s, (4.6, 9.4), 2.7, '#ffb040', d=40); maple(s, (-3.8, 13.6), 2.2, '#e0482c', d=120)
@shape
def sword7(s, m): # 月影。三日月の鍔
    hilt(s, m, gem='#fff0b0'); crescent(s, (0, 6.2), 4.6, 1.5, Sub(('gold', '#e8b84a'), ('gold', '#fff0b0')), 200, 340, y=-.6); edge_blade(s, [(0, 2.4), (0, 9), (0, 15), (0, 20.8)], [1.6, 1.45, 1.6, 0], .8, m); star(s, (0, 3.2), 2., '#fff6c8'); star(s, (3.8, 14), 1.4, '#c8dcff'); star(s, (-3.4, 17.6), 1.1, '#c8dcff')
@shape
def sword8(s, m): # 刻印。欠けた石の大剣
    hilt(s, m, 1.5); cross(s, m, 3.8, -.1, 1.4, None, tips=None); flat(s, (0, 0, 11), [(-2.9, -8.4), (2.9, -8.4), (2.9, -2), (2.2, -1.2), (2.9, -.2), (2.9, 5), (.6, 7.4), (0, 6.2), (-1.5, 9), (-2.9, 6.4), (-2.9, 1.8), (-2.3, 1), (-2.9, 0)], m.main[1], 'stone', 1., .22, 1.45)
    for k, z in enumerate((5.6, 9.4, 13.2)): rune(s, (0, z), 1.25, m.glow[1], k)
    for x, z, r in ((3.6, 18.4, .9), (.9, 20.4, .75), (-3.8, 19, .65)): s.gem((x, 0, z - r), r, r * 2.4, m.edge[1], (.3, 0, 1), 5, 'stone')
@shape
def sword9(s, m): # 聖樹
    hilt(s, m, gem='#58c880'); cross(s, m, 3.4, .9, gem='#6ce0a0'); edge_blade(s, [(0, 2.4), (0, 9), (0, 15), (0, 21)], [1.5, 1.9, 1.7, 0], .8, m, cols=('#ffffff', '#f8f0dc', '#dccca4', '#fff0b8')); s.tube([(0, -1., 4), (0, -1.1, 11), (0, -1, 17)], [.4, .35, .15], '#e8b84a', 'gold', 6, 3)
    for d, x in ((152, -1.4), (118, -1.6), (28, 1.4), (62, 1.6)): leaf(s, (x, 2.4), d, 6.2 if d in (118, 62) else 5.4, 1.5, LEAF if d in (118, 62) else GREEN)
@shape
def sword10(s, m): # 晶竜。竜の翼膜のような広い刃
    hilt(s, m); [horn(s, [(0, 2.2), (d * 3, 1.8), (d * 5, 3.6), (d * 5.2, 6.2)], 1.3, m.trim[1]) for d in (-1, 1)]; edge_blade(s, [(0, 2.4), (1., 8), (1.4, 13), (-1.4, 20.4)], [1.6, 3.1, 3.2, 0], .9, m, both=False); [s.gem((x, -.9, z), .8, 3.4, '#f4fcff', (.25 * k, -.1, 1)) for k, (x, z) in enumerate(((.6, 5), (1.7, 8.6), (1., 12.6)))]; s.gem((0, -1.4, 1.2), 1.1, 2.6, '#ffd060')
for i, (k, h) in enumerate((('mist', .74), ('amber', .76), ('maple', .74), ('moon', .74), ('rune', .74), ('holy', .74), ('prism', .74))): item(f'sword{i + 4}', eval(f'sword{i + 4}'), k, held=h)
@shape
def wildfire(s, m): # 焔紋の剣
    hilt(s, m, gem='#ffd060'); cross(s, m, 4., .9, gem='#ffd060'); edge_blade(s, [(0, 2.4), (.7, 6.4), (-.7, 11), (.7, 15), (-.4, 21)], [1.7, 2., 1.8, 1.6, 0], .8, m, cols=('#ffe070', '#ff8a34', '#e04c28', '#ffb048')); flame(s, (2.7, 6.4), 1.9); flame(s, (-2.7, 11), 1.7); flame(s, (2.4, 14.8), 1.3)
@shape
def moonrise(s, m): # 三日月の太刀
    grip(s, -5, 1.6, .8, m, 7); s.ball((0, 0, -5.4), 1., '#e8b84a', 'gold', 10); s.lathe([(0, -.4), (2.3, -.3), (2.4, .2), (0, .4)], '#e8b84a', 'gold', (0, 0, 1.9), (.2, -.5, 1)); edge_blade(s, [(0, 2.2), (.6, 8), (-.4, 14), (-3.6, 20)], [1.3, 1.35, 1.25, 0], .7, m, both=False, cols=('#eef6ff', '#b8ccf4', '#4a64b8', '#30407c')); crescent(s, (-4.2, 11.4), 4.2, .85, m, 110, 265, th=.4, y=-1, cols=('#fff6c8', '#ffe690', '#e8c058', '#fff6c8'), mat='glow')
@shape
def jadehorn(s, m): # 翠角の剣
    hilt(s, m, gem='#a8f4cc'); [horn(s, [(d * .6, 2), (d * 3.4, 2.4), (d * 4.6, 5), (d * 3.8, 7.4)], 1.1, '#2f9a68', '#d8ffe8') for d in (-1, 1)]; edge_blade(s, [(0, 2.2), (-1.2, 8), (.8, 14), (3.8, 19.4)], [1.8, 2.3, 1.9, 0], 1., m, both=False); s.gem((0, -1.4, 1), 1.2, 3., '#ffd060'); [s.tube([(x - .9, -1, z), (x + .8, -1.1, z + .8)], .3, '#c8ffe0', 'glow', 6, 2) for x, z in ((-.7, 6.4), (-.6, 9.2), (.2, 12), (1.3, 14.6))]
item('wildfire', wildfire, 'maple', held=.74); item('moonrise', moonrise, 'moon', held=.74); item('jadehorn', jadehorn, 'jade', held=.76)

# ---- 鎚矛 ----
def rod(s, m, top=11, r=.85, col=None, mat='wood'): shaft(s, -5, top, r, col or '#8a5a38', mat, m.grip[1], m.trim[1]); s.lathe([(r, -.8), (r * 1.9, 0), (r * 1.7, .8), (r, 1.4)], m.trim[1], 'gold', (0, 0, top - .8), n=14)
@shape
def mace1(s, m):
    rod(s, m, 11); s.ball((0, 0, 14.4), 3.9, m.main[1], m.main[0], 20)
    for x, z in ((0, 1), (1, 0), (-1, 0), (.72, .72), (-.72, .72), (.72, -.72), (-.72, -.72)): s.lathe([(1.05, 0), (.8, 1), (0, 2.5)], m.edge[1], m.edge[0], (x * 3.5, 0, 14.4 + z * 3.5), (x, 0, z), 8, False)
    for x, z in ((1.2, 1), (-1.2, 1), (0, -1.4)): s.ball((x, -3.6, 14.4 + z), .8, m.edge[1], m.edge[0], 8)
@shape
def mace2(s, m):
    rod(s, m, 10.6); s.ball((0, 0, 14), 3.7, '#a8583c', 'leather', 18); s.lathe([(3.6, -.6), (4.1, 0), (3.6, .6)], '#6a3428', 'leather', (0, 0, 14), (.2, 0, 1))
    for a in (90, 38, 142, -12, 192): c, q = math.cos(math.radians(a)), math.sin(math.radians(a)); horn(s, [(c * 3, 14 + q * 3), (c * 5, 14 + q * 5 + .3), (c * 6.4, 14 + q * 6.4 + 1.2)], 1.15, m.main[1], '#fffaf0')
@shape
def mace3(s, m): rod(s, m, 10.4); s.lathe([(1.6, -4.2), (4.2, -2.4), (4.8, 0), (4.2, 2.4), (1.8, 4.4), (0, 4.6)], m.main[1], 'gem', (0, 0, 14.4), (.0, -.12, 1), 6, False); s.lathe([(4.7, -.7), (5.1, 0), (4.7, .7)], '#e8b84a', 'gold', (0, 0, 14.4), (.0, -.12, 1), 6, False); star(s, (0, 14.4), 2.6, '#ffe070', y=-5.2)
@shape
def mace4(s, m): # 大鰐の顎
    rod(s, m, 9.6); c = Clay(.3, .7); c.limb([(-.6, 0, 9.6), (-3.4, 0, 13), (-3.2, 0, 17), (-.6, 0, 20)], [2.2, 2.2, 1.7, .9], m.main[1], mat='scale'); c.limb([(.8, 0, 9.6), (3.8, 0, 12), (5.2, 0, 15), (4.6, 0, 18)], [2., 1.9, 1.4, .8], mix(m.main[1], '#1c4058', .3), mat='scale', group=2); c.ball((-3.8, -1.2, 11.4), 1.1, m.main[1], mat='scale', k=.4); s.clay(c); s.ball((-3.9, -2.2, 11.6), .75, '#ffd84a', 'glow', 10)
    for x, z, d in ((-1.4, 13, 1), (-1.4, 15.4, 1), (-.9, 17.8, 1), (2.2, 12.6, -1), (3.4, 14.8, -1), (3.8, 17, -1)): s.lathe([(.65, 0), (0, 2)], '#ffffff', 'bone', (x, -.6, z), (d, 0, .15), 8, False)
@shape
def mace5(s, m): # 琥珀を抱く根
    rod(s, m, 9.6); s.ball((0, 0, 14.4), 3.9, m.main[1], 'gem', 20); s.ball((-1.3, -3.4, 15.9), .7, '#ffffff', 'glow', 8)
    for d in (-1, 1): s.tube([(d * .6, -.6, 9), (d * 3.6, -1.6, 10.8), (d * 5, -.8, 14.6), (d * 3.2, -1.2, 18.8), (d * 1.2, -.6, 19.6)], [1.2, 1.1, .9, .6, .25], '#7a5030', 'wood', 8)
    s.tube([(0, -2, 9.6), (-.6, -4, 11.6), (.6, -4.4, 14)], [.9, .7, .2], '#8a5c38', 'wood', 8); leaf(s, (-4.4, 16.8), 130, 4, 1.4, LEAF); leaf(s, (1.2, 9.4), -20, 4, 1.4, GREEN)
@shape
def mace6(s, m): # 紅葉の羽を持つ鎚
    rod(s, m, 10); s.ball((0, 0, 14), 2.7, '#5c2430', 'metal', 16)
    for a in (90, 18, 162, -54, 234): c, q = math.cos(math.radians(a)), math.sin(math.radians(a)); maple(s, (c * 3.9, 14 + q * 3.9), 3., ['#f0702c', '#d8402c', '#ffa03c', '#e8582c', '#ffb850'][a % 5], y=-.6, d=a)
    disc(s, (0, 14), 1.9, '#ffd060', -2.6, 'gem'); s.ball((0, -3.2, 14), .8, '#5c2430', 'dark', 10, (.5, .5, 1.2))
@shape
def mace7(s, m): rod(s, m, 9.4, col='#344080', mat='metal'); crescent(s, (0, 14.4), 4.6, 1.9, m, -200, 20, y=.2, cols=('#dce8ff', '#6c88d8', '#4058a8', '#a8bcf0')); s.ball((0, -.6, 15.4), 2.5, '#fff0b0', 'glow', 18); star(s, (4.4, 19.4), 1.3, '#ffffff'); star(s, (-4.8, 9.6), 1.1, '#c8dcff')
@shape
def mace8(s, m): # 浮遊する石塊
    rod(s, m, 9.6); c = Clay(.3, .3); c.box((0, 0, 14.2), (4.4, 3, 3.9), m.main[1], .7, ry=8, mat='stone'); s.clay(c); rune(s, (0, 14.2), 2.2, m.glow[1], 0, -3.6); s.lathe([(4.7, -.6), (4.9, 0), (4.7, .6)], m.trim[1], 'gold', (0, 0, 11), (.14, 0, 1), 4)
    for x, z, r in ((-5.4, 19.4, 1.2), (.4, 20.8, 1.), (5.8, 18.6, 1.4)): s.gem((x, 0, z - r), r, r * 2.2, m.edge[1], (.3, -.2, 1), 5, 'stone')
@shape
def mace9(s, m): # 聖木の香炉
    rod(s, m, 9.6, col='#e8dcc0'); s.lathe([(1.4, -4), (3.4, -3.2), (4.2, -1), (4.2, 1.2), (3.4, 3), (1.2, 4.6), (0, 5.4)], m.main[1], 'bone', (0, 0, 14), n=8, smooth=False); [s.lathe([(4.1, -.5), (4.6, 0), (4.1, .5)], '#e8b84a', 'gold', (0, 0, z), n=16) for z in (12.4, 15.6)]; s.gem((0, -4.3, 12.4), 1.2, 3.4, '#6ce0a0'); s.ball((0, 0, 19.8), .9, '#e8b84a', 'gold', 10)
    for d in (160, 20): leaf(s, (0, 9.4), d, 5.6, 1.7, LEAF)
@shape
def mace10(s, m): # 晶竜の頭
    rod(s, m, 9.6); [s.gem((x, 0, 14), 1.7 * k, 7.4 * k, m.main[1], (d, 0, 1), 6) for x, d, k in ((-1.6, -.45, .9), (1.6, .45, .9), (0, 0, 1.15))]; [horn(s, [(d * 1.4, 11.6), (d * 5, 11.4), (d * 6.6, 14.6), (d * 5.6, 18)], 1.4, m.trim[1]) for d in (-1, 1)]; s.ball((0, -1.4, 12.4), 2.4, m.trim[1], 'scale', 14); s.ball((0, -3.4, 12.6), 1.2, '#ffd060', 'glow', 12); s.ball((0, -4.4, 12.6), .5, '#3a2010', 'dark', 8, (.5, .5, 1.6))
for i, k in enumerate(('iron', 'fang', 'jade', 'mist', 'amber', 'maple', 'moon', 'rune', 'holy', 'prism')): item(f'mace{i + 1}', eval(f'mace{i + 1}'), k, held=.72)
@shape
def warden(s, m): # 古木の鎚矛。実と葉
    rod(s, m, 10.4, col='#7a5030'); s.ball((0, 0, 14.4), 3.9, '#8a5a34', 'wood', 14); s.ball((-.6, -2.2, 15), 2.5, '#d8483c', 'gem', 16)
    for d, x, z in ((150, -2.6, 16), (100, -.6, 18), (40, 2.8, 16.6), (-10, 3.4, 13.4), (200, -3, 12.6)): leaf(s, (x, z), d, 4.4, 1.6, LEAF if d in (100, -10) else GREEN)
@shape
def thunderous(s, m): # 雷鼓の鎚
    rod(s, m, 10.4); s.lathe([(0, -5.6), (3.3, -5.6), (3.7, -5), (3.7, -4), (3.1, -3.4), (3.1, 3.4), (3.7, 4), (3.7, 5), (3.3, 5.6), (0, 5.6)], '#e8b84a', 'gold', (0, 0, 13.4), (1, 0, 0), 20); s.lathe([(3.2, -2.8), (3.3, 0), (3.2, 2.8)], '#8c5cd0', 'cloth', (0, 0, 13.4), (1, 0, 0), 20); [flat(s, (x, -.6, z), [(p * k, q * k) for p, q in ((-.4, -2.6), (1.7, .5), (.5, .4), (1, 2.6), (-1.5, -.4), (-.2, -.3))], '#fff08a', 'glow', .3) for x, z, k in ((0, 13.4, 0), (-5, 19.2, 1), (5.4, 19, .9), (0, 20.2, 1.1))][1:]
    flat(s, (0, -3.9, 13.4), [(-.4, -2.6), (1.7, .5), (.5, .4), (1, 2.6), (-1.5, -.4), (-.2, -.3)], '#fff08a', 'glow', .3)
item('warden', warden, 'fang', held=.72); item('thunderous', thunderous, 'mist', held=.72)

# ---- 杖 ----
LOW = -11
def staff(fn): # 柄の下端 a を、アイコンでは短くする
    def f(s, m, a=-11): global LOW; LOW = a; fn(s, m)
    f.__name__ = fn.__name__; return shape(f)
def pole(s, m, b=11, r=.85, col=None, mat='wood', cap=None): shaft(s, LOW, b, r, col or '#8a5a38', mat, m.grip[1], cap or m.trim[1])
@staff
def staff1(s, m): # 若枝
    s.tube([(-.6, 0, LOW), (.5, 0, LOW * .45), (-.4, 0, 1), (.4, 0, 7), (-1., 0, 11)], [.75, .9, .85, .8, .75], '#9a6a3c', 'wood', 8); s.tube([(-1., 0, 11), (-2.6, 0, 13.4), (-1.2, 0, 16.4), (2, 0, 16), (2.6, 0, 13.2), (.6, 0, 12.4)], [.8, .85, .8, .65, .5, .3], '#a8743f', 'wood', 8); s.ball((.4, -.6, 14.2), 1.5, '#6ce0a0', 'gem', 14); leaf(s, (-2.2, 14.6), 150, 4.6, 1.6, LEAF); leaf(s, (.6, 7.4), 20, 4.4, 1.5, GREEN)
@staff
def staff2(s, m): # 白骨
    pole(s, m, col='#e8dcb8', mat='bone'); c = Clay(.28, .7); c.ball((0, 0, 14.4), (3.4, 3, 3.1), m.main[1], mat='bone'); c.ball((0, -.8, 11.9), (2., 2, 1.5), m.main[1], mat='bone'); s.clay(c)
    for d in (-1, 1): s.ball((d * 1.35, -2.6, 14.1), 1., '#3a1c28', 'dark', 10, (1, .6, 1.1)); s.ball((d * 1.35, -3.1, 14.1), .42, '#ff7a50', 'glow', 8); horn(s, [(d * 2.4, 16), (d * 4.8, 17), (d * 5, 20)], 1.1, '#a8443c')
    [s.tube([(x, -2.6, 11.4), (x, -2.4, 10.6)], .28, '#6a4a40', 'dark', 6, 2) for x in (-.8, 0, .8)]
@staff
def staff3(s, m): pole(s, m, b=9.6); ringx(s, (0, 14.4), 4.2, .85, '#e8b84a', 'gold', a0=-70, a1=250, taper=True); s.gem((0, -.2, 10.8), 2.1, 7.4, m.main[1]); [s.ball((d * 1.5, 0, 9.9), .9, '#e8b84a', 'gold', 10) for d in (-1, 1)]; star(s, (3.4, 18.6), 1.4, '#e8fff4')
@staff
def staff4(s, m): # 霧鋼。氷の羽と雫
    pole(s, m, b=9, col='#d8e0e8', mat='bone'); drop(s, (0, 12.6), 2.2, '#58b8e8', y=-1.2)
    for d in (-1, 1): [edge_blade(s, [(d * .8, 9.6 + k), (d * (3.4 - k * .4), 12.4 + k * 1.6), (d * (4.6 - k * 1.2), 17 + k * 2)], [.5, 1.05, 0], .5, m, y=.4 + k * .3, sub=4) for k in (0, 1)]
@staff
def staff5(s, m): # 琥珀
    s.tube([(.4, 0, LOW), (-.5, 0, LOW * .36), (.4, 0, 3), (0, 0, 9.4)], [.7, .9, .85, 1.1], '#7a5030', 'wood', 8); [s.tube([(0, 0, 9), (d * 3, -.2, 10.4), (d * 4.6, -.2, 14), (d * 3.4, -.2, 18), (d * 1., -.4, 19.8)], [1.1, 1., .85, .6, .25], '#8a5c38', 'wood', 8) for d in (-1, 1)]; s.gem((0, -.2, 10.6), 2.2, 7.4, m.main[1]); leaf(s, (-4, 17), 140, 4.6, 1.5, LEAF); leaf(s, (.6, 5.4), 24, 4, 1.4, GREEN)
@staff
def staff6(s, m): # 紅葉と炎
    pole(s, m, b=9.4, col='#5c3430'); ringx(s, (0, 13.6), 4.3, .85, '#e8b84a', 'gold', a0=-90, a1=140, taper=True); flame(s, (0, 13), 3.); maple(s, (-3.4, 10), 2.8, '#f0702c', d=140); maple(s, (3.6, 7), 2.1, '#ffb040', d=30)
@staff
def staff7(s, m): pole(s, m, b=9.4, col='#344080', mat='metal'); crescent(s, (0, 14.4), 4.7, 1.7, m, -215, 35, y=.2, cols=('#fff6d0', '#f4d070', '#c89838', '#ffe898'), mat='gold'); s.ball((.2, -.6, 14.8), 2.2, '#a8ccff', 'glow', 16); star(s, (0, 9.6), 1.8, '#fff6c8'); star(s, (4.8, 19), 1.2, '#ffffff')
@staff
def staff8(s, m): # 幽灯の灯籠
    pole(s, m, b=15, col='#5c5468'); s.tube([(0, 0, 14.6), (.4, 0, 18.4), (3, 0, 19.8), (5, 0, 18.2)], [.8, .8, .7, .5], '#5c5468', 'wood', 8); c = (4.8, 0, 12.6); s.lathe([(0, 4.6), (.7, 4.4), (2.9, 2.6), (2.7, 2.1)], m.trim[1], 'gold', c, n=6, smooth=False); s.lathe([(2.3, 2.1), (2.3, -2.4)], '#2c5c60', 'gem', c, n=6, smooth=False); s.lathe([(2.6, -2.2), (2.9, -2.7), (1.6, -3.4), (0, -3.4)], m.trim[1], 'gold', c, n=6, smooth=False); flame(s, (4.8, 12.4), 1.9, -2.6, ('#28b8b0', '#6cf0dc', '#eafffa')); rune(s, (0, 9), 1.1, m.glow[1], 2)
@staff
def staff9(s, m): pole(s, m, b=9.4, col='#ece4cc'); ringx(s, (0, 14.6), 4.4, .95, '#e8b84a', 'gold'); s.gem((0, -.4, 11.2), 1.9, 6.6, '#68b0f8'); [leaf(s, (d * .4, 9.4), 90 - d * k, 6.2 - k * .02, 1.6, c, y=-1.2) for d in (-1, 1) for k, c in ((72, LEAF),)]; [s.ball((math.cos(a) * 4.4, -.6, 14.6 + math.sin(a) * 4.4), .9, '#fff0b8', 'glow', 8) for a in np.radians((0, 90, 180))]
@staff
def staff10(s, m): # 竜の爪が抱く瞳
    pole(s, m, b=9, col='#3c7050', mat='scale'); s.ball((0, 0, 14.2), 3.5, '#f0a030', 'gem', 20); s.ball((0, -3.4, 14.2), 1.3, '#2c1810', 'dark', 12, (.42, .4, 1.9)); s.ball((-1.6, -3.1, 15.8), .6, '#ffffff', 'glow', 8); [horn(s, [(d * .8, 9, 0), (d * 4.4, 10.4, -.6), (d * 5.4, 14.4, -.6), (d * 3.6, 18.6, -.6)], 1.4, '#4c8a58') for d in (-1, 1)]; [s.gem((d * 1.2, 0, 8.4), .8, 3.4, m.main[1], (d * 1.4, -.4, .4)) for d in (-1, 1)]
for i, k in enumerate(('wood', 'fang', 'jade', 'mist', 'amber', 'maple', 'moon', 'rune', 'holy', 'prism')): item(f'staff{i + 1}', eval(f'staff{i + 1}'), k, held=.68, only=dict(a=-4.5))
@staff
def distant(s, m): # 嵐雲の杖
    pole(s, m, b=9.4, col='#4a3c78'); c = Clay(.3, .5); [c.ball(p, r, '#8c84b8', mat='cloth') for p, r in (((-4, 0, 13), 2.2), ((4, 0, 13), 2.3), ((-1.6, 0, 16), 2.7), ((2, 0, 15.4), 2.4), ((0, -.6, 12.6), 2.4))]; s.clay(c); [flat(s, (x, -3, z), [(p * k, q * k) for p, q in ((-.4, -3), (1.9, .6), (.5, .5), (1.2, 3), (-1.7, -.4), (-.2, -.3))], '#fff08a', 'glow', .3) for x, z, k in ((0, 11, 1.), (-4.4, 9.6, .7), (4.6, 9.4, .75))]
@staff
def triad(s, m): # 三宝珠
    pole(s, m, b=9.6, col='#ece4cc'); [s.tube([(0, 0, 9), (x * .6, 0, 10.4), (x, 0, z - 1.4)], [.8, .7, .6], '#e8b84a', 'gold', 8) for x, z in ((-4, 13.4), (4, 13.4), (0, 17.6))]
    for x, z, c in ((-4, 13.8, '#f0583c'), (4, 13.8, '#b080f8'), (0, 18, '#58b8f8')): s.ball((x, 0, z), 2.3, c, 'gem', 16); s.ball((x - .8, -2., z + .9), .5, '#ffffff', 'glow', 8)
item('distant', distant, 'amber', held=.68, only=dict(a=-4.5)); item('triad', triad, 'rune', held=.68, only=dict(a=-4.5))

# ---- 小刀 ----
def haft(s, m, gem=None): grip(s, -3.2, 1.2, .85, m, 4); s.ball((0, 0, -3.8), 1.15, m.trim[1], m.trim[0], 12); (gem and s.ball((0, -.9, -3.8), .65, gem, 'gem', 8))
def collar(s, m, w=2.6): s.tube([(-w, 0, 1.6), (0, 0, 1.4), (w, 0, 1.6)], [.7, 1.05, .7], m.trim[1], m.trim[0], 10, 4)
@shape
def knife1(s, m): haft(s, m); collar(s, m); edge_blade(s, [(0, 1.8), (.3, 6), (-.6, 12.4)], [1.5, 1.6, 0], .7, m, both=False)
@shape
def knife2(s, m): haft(s, m); collar(s, m, 2.2); edge_blade(s, [(0, 1.8), (1, 6.4), (-1.8, 12.4)], [1.7, 1.7, 0], .8, m, both=False); [s.tube([(x, -.9, z), (x + 1.3, -.9, z + .5)], .28, '#c8a878', 'dark', 6, 2) for x, z in ((-.2, 4.4), (0, 6.6))]
@shape
def knife3(s, m): haft(s, m, '#ffd060'); collar(s, m, 2.8); edge_blade(s, [(0, 1.8), (0, 7), (0, 12.8)], [1.5, 2.2, 0], .8, m); s.gem((0, -1.1, .6), .8, 2., '#ffd060')
@shape
def knife4(s, m): haft(s, m, '#58c8e8'); collar(s, m, 2.8); edge_blade(s, [(0, 1.8), (.6, 6), (0, 12.8)], [1.3, 1.6, 0], .7, m); drop(s, (4.4, 5.4), 1.5, '#58b8e8'); drop(s, (-3.6, 9.4), .9, '#8cd8f4')
@shape
def knife5(s, m): haft(s, m); collar(s, m, 2.4); edge_blade(s, [(0, 1.8), (.4, 7), (-.4, 13)], [1.7, 1.8, 0], .8, m, both=False); s.tube([(1.6, -.4, .8), (3.8, -.4, -.4), (3.4, -.4, -3), (1, -.4, -3.6)], [.6, .6, .5, .4], '#8a5c38', 'wood', 8); leaf(s, (-1.6, 1.8), 150, 4., 1.4, LEAF); s.ball((.2, -.9, 5.4), .6, '#fff2b0', 'glow', 8)
@shape
def knife6(s, m): haft(s, m, '#ffb048'); edge_blade(s, [(0, 1.6), (.7, 7), (-1.4, 13)], [1.4, 1.7, 0], .7, m, both=False); maple(s, (0, 1.6), 3.4, '#ffa03c', d=90)
@shape
def knife7(s, m): haft(s, m, '#fff0b0'); crescent(s, (0, 4), 3.4, 1.1, Sub(G, ('gold', '#fff0b0')), 205, 335, y=-.6); edge_blade(s, [(0, 1.4), (1.2, 6.4), (-1.8, 13)], [1.2, 1.7, 0], .7, m, both=False); star(s, (3.8, 10), 1.3, '#dce8ff')
@shape
def knife8(s, m): haft(s, m, m.glow[1]); collar(s, m, 2.8); flat(s, (0, 0, 6.6), [(-1.9, -4.8), (1.9, -4.8), (1.9, -1), (1.5, -.2), (1.9, .6), (1.6, 3), (-.4, 6.2), (-1.9, 3.4)], m.main[1], 'stone', .8, .24, 1.45); rune(s, (0, 4.6), 1., m.glow[1], 1); rune(s, (-.1, 7.8), .9, m.glow[1], 0); s.gem((3, 0, 9.6), .7, 1.7, m.edge[1], (.3, 0, 1), 5, 'stone')
@shape
def knife9(s, m): haft(s, m, '#6ce0a0'); [wing(s, (d * .8, 1.6), 90 - d * 56, 6.2, '#ffffff', 3, d, w=1.3) for d in (-1, 1)]; edge_blade(s, [(0, 1.6), (0, 7), (0, 13.4)], [1.2, 1.6, 0], .7, m, cols=('#ffffff', '#f8f0dc', '#dccca4', '#fff0b8')); s.gem((0, -1.4, .4), .9, 2.4, '#6ce0a0')
@shape
def knife10(s, m): haft(s, m, '#ffd060'); [horn(s, [(0, 1.4), (d * 2.4, 1.6), (d * 3.2, 3.8)], .95, m.trim[1]) for d in (-1, 1)]; edge_blade(s, [(0, 1.6), (2.2, 6), (1.2, 10.4), (-3., 13)], [1.4, 2., 1.7, 0], .8, m, both=False); s.gem((.9, -.9, 3.6), .7, 2.8, '#f4fcff', (.3, 0, 1))
for i, k in enumerate((Sub(('steel', '#9fb0c8'), ('steel', '#dfe9f6'), grip=('leather', '#3f8a4c')), 'fang', 'jade', 'mist', 'amber', 'maple', 'moon', 'rune', 'holy', 'prism')): item(f'knife{i + 1}', eval(f'knife{i + 1}'), k, held=.8)
@shape
def viper(s, m): # 蛇牙の小刀
    s.tube([(-1.8, 0, -4.4), (1.2, 0, -3), (-1., 0, -1), (.8, 0, 1), (0, 0, 2.6)], [.4, .8, 1., 1.05, 1.2], '#3f9a50', 'scale', 10); c = Clay(.26, .5); c.ball((0, -.2, 3.2), (1.9, 1.5, 1.6), '#4cb060', mat='scale'); s.clay(c); [s.ball((d * 1., -1.5, 3.6), .5, '#ffd84a', 'glow', 8) for d in (-1, 1)]; edge_blade(s, [(0, 3.8), (1., 8), (-1.8, 14)], [1.2, 1.4, 0], .7, m, both=False, cols=('#fff4ff', '#d8a8f0', '#a068c8', '#7c48a4')); drop(s, (3.4, 6.4), 1., '#b468e0'); drop(s, (-3.4, 9.6), .75, '#b468e0')
item('viper', viper, 'jade', held=.8)

# ---- 弓。矢を放つ向きを +z とし、弓幹は左右に広がる ----
def limbs(s, m, w=11, back=6.2, r=1.05, recurve=1.8, col=None, tip=None, mat=None):
    """左右の弓幹と弦"""
    col, tip, mat = col or m.main[1], tip or m.edge[1], mat or m.main[0]
    for d in (-1, 1): s.tube([(0, 0, 0), (d * w * .36, 0, .5), (d * w * .74, 0, -back * .42), (d * w * .95, 0, -back), (d * w * 1.06, 0, -back + recurve)], [r * 1.15, r * 1.15, r, r * .72, r * .42], [col, col, tip], mat, 10, 5)
    s.tube([(-w * .97, 0, -back + .2), (0, 0, -back + .2), (w * .97, 0, -back + .2)], .22, '#f4ecd8', 'cloth', 6, 2); s.tube([(-1.9, 0, .2), (0, 0, .1), (1.9, 0, .2)], [r * 1.3, r * 1.45, r * 1.3], m.grip[1], m.grip[0], 10, 4)
def arrow(s, m, head=None, col='#c89a60', fl='#f0f0f0', a=-6, b=10.5):
    s.tube([(0, -.8, a), (0, -.8, b)], .36, col, 'wood', 8, 2); edge_blade(s, [(0, b - .6), (0, b + .8), (0, b + 3.6)], [.5, 1.35, 0], .5, m, y=-.8, cols=[head] * 4 if head else None); [s.cards(np.array([(0, -.9, a + .6 + k * 1.1)]), np.array([(0, -1., 0)]), np.array([(d * .8, 0, -.6)]), 2.4, .9, fl, 'leaf', fold=.1) for d in (-1, 1) for k in (0, 1)]
def bow(fn):
    def f(s, m, shot=False): fn(s, m, shot)
    f.__name__ = fn.__name__; return shape(f)
@bow
def bow1(s, m, shot): limbs(s, m, col='#a06c3c', tip='#7a4a2c', mat='wood'); [s.lathe([(1.1, -.3), (1.3, 0), (1.1, .3)], '#e8d8b0', 'cloth', (d * 5.2, 0, -.6), (d, 0, -.5), 10) for d in (-1, 1)]; shot and arrow(s, m)
@bow
def bow2(s, m, shot): limbs(s, m, r=1.2, col=m.main[1], tip='#fff8e4', mat='bone'); [horn(s, [(d * 4, .8), (d * 4.8, 2.8)], .8, '#a8443c') for d in (-1, 1)]; shot and arrow(s, m, fl='#e06050')
@bow
def bow3(s, m, shot): limbs(s, m, r=1.15); [s.ball((d * 7.6, 0, -2.2), 1.3, '#e8b84a', 'gold', 10) for d in (-1, 1)]; s.gem((0, -1.4, -.8), 1., 2.4, '#ffd060'); shot and arrow(s, m, fl='#7cd8a0')
@bow
def bow4(s, m, shot): limbs(s, m, w=11.4, recurve=3); [edge_blade(s, [(d * 3, .4), (d * 6, 2.2), (d * 10, .6)], [.6, 1.2, 0], .4, m, y=.4) for d in (-1, 1)]; drop(s, (0, .4), 1.1, '#58b8e8', -1.8); shot and arrow(s, m, fl='#a8e4f0')
@bow
def bow5(s, m, shot): limbs(s, m, r=1.2, col='#8a5c38', tip='#6a4028', mat='wood'); [s.gem((d * 6.4, -.6, -1.8), 1.1, 3.4, m.main[1], (d, 0, 1)) for d in (-1, 1)]; leaf(s, (-3, .8), 116, 4, 1.4, LEAF); leaf(s, (3, .8), 50, 3.6, 1.3, GREEN); shot and arrow(s, m, fl='#ffd880')
@bow
def bow6(s, m, shot): limbs(s, m, r=1.1, col='#a83428', tip='#ffb45c'); maple(s, (-7.4, -1.2), 3., '#f0702c', d=130); maple(s, (7.6, -1.4), 2.7, '#ffa03c', d=50); shot and arrow(s, m, fl='#ff8a40')
@bow
def bow7(s, m, shot): crescent(s, (0, -8.4), 9.4, 1.9, m, 8, 172, y=0, cols=('#eef4ff', '#7c98e0', '#4058a8', '#c4d4f8')); s.tube([(-9.2, 0, -7.2), (9.2, 0, -7.2)], .22, '#fff6d0', 'cloth', 6, 2); s.tube([(-1.9, 0, .8), (1.9, 0, .8)], 1.5, m.grip[1], 'leather', 10, 2); star(s, (-6.6, -1.2), 1.7, '#fff6c8'); star(s, (6.6, -1.2), 1.7, '#fff6c8'); shot and arrow(s, m, fl='#c4d4f8')
@bow
def bow8(s, m, shot): # 浮遊する石片の弓
    for d in (-1, 1):
        for k, (x, z, a, l) in enumerate(((3.6, .1, -8, 2.2), (7.4, -1.8, -38, 2.1), (10, -5, -62, 1.8))): b = math.radians(a); u, v = V3(math.cos(b) * d, 0, math.sin(b)), V3(-math.sin(b) * d, 0, math.cos(b)); q = [u * l + v * .3, u * l * .7 + v * 1.25, -u * l * .8 + v * 1.25, -u * l - v * .1, -u * l * .7 - v * 1.2, u * l * .8 - v * 1.1]; flat(s, (d * x, 0, z), [(e[0], e[2]) for e in (q if d < 0 else q[::-1])], m.main[1], 'stone', .8, .2, 1.4); s.ball((d * x, -1, z), .5, m.glow[1], 'glow', 8)
    s.tube([(-10.2, 0, -5.8), (10.2, 0, -5.8)], .25, m.glow[1], 'glow', 6, 2); s.tube([(-1.8, 0, .2), (1.8, 0, .2)], 1.4, m.grip[1], 'leather', 10, 2); shot and arrow(s, m, head='#58ecdc', fl='#a8f4ec')
@bow
def bow9(s, m, shot): limbs(s, m, r=1.1, tip='#e8b84a'); [wing(s, (d * 3.2, .8), 90 - d * 24, 6, '#ffffff', 4, d, y=.4, w=1.2, step=26) for d in (-1, 1)]; s.gem((0, -1.5, -.8), 1., 2.6, '#6ce0a0'); shot and arrow(s, m, fl='#a8ecb8')
@bow
def bow10(s, m, shot): limbs(s, m, r=1.35, col=m.trim[1], tip='#fff4dc', mat='horn', recurve=3.4); [s.gem((d * x, 0, z), 1., h, m.main[1], (d * .5, 0, 1)) for d in (-1, 1) for x, z, h in ((3.4, .8, 4.2), (6.4, -.4, 3.6), (8.8, -2.6, 2.8))]; s.ball((0, -1.3, .2), 1.1, '#ffd060', 'glow', 10); shot and arrow(s, m, head='#a8d8ff', fl='#a8d8ff')
for i, k in enumerate(('wood', 'fang', 'jade', 'mist', 'amber', 'maple', 'moon', 'rune', 'holy', 'prism')): item(f'bow{i + 1}', eval(f'bow{i + 1}'), k, held=.86, tilt=45, only=dict(shot=True))

# ---- 魔典。正面を向いた本 ----
def book(s, m, cover, page='#f4e8c8', corner='#e8b84a', clasp=None, spine=None, mat='leather'):
    w, h, z = 5.4, 7., 4.; s.slab([(-w + .4, .8, z - h + .5), (w + .5, .8, z - h + .5), (w + .5, .8, z + h - .6), (-w + .4, .8, z + h - .6)], 1.3, page, 'cloth', bevel=.02); s.slab([(-w, 2.2, z - h), (w + 1, 2.2, z - h), (w + 1, 2.2, z + h), (-w, 2.2, z + h)], .3, mix(cover, '#000000', .35), mat, bevel=.02)
    s.slab([(-w, -.9, z - h), (w, -.9, z - h), (w, -.9, z + h), (-w, -.9, z + h)], .5, cover, mat, bevel=.08); s.tube([(-w - .1, .6, z - h + .2), (-w - .1, .6, z + h - .2)], 1.6, spine or mix(cover, '#000000', .25), mat, 12, 2)
    if corner: [flat(s, (x * (w - 1.1), -1.6, z + q * (h - 1.1)), [(x * 1.2, q * 1.2), (x * 1.2, -q * 1.3), (-x * 1.3, q * 1.2)][::x * q], corner, 'gold', .3) for x in (-1, 1) for q in (-1, 1)]
    if clasp: s.slab([(w - 1.6, -1.6, z - .9), (w + 1.4, -1.6, z - .9), (w + 1.4, -1.6, z + .9), (w - 1.6, -1.6, z + .9)], .3, clasp, 'gold', bevel=.1)
@shape
def tome1(s, m): book(s, m, '#a8683c', corner=None); s.slab([(-3, -1.6, 1), (3, -1.6, 1), (3, -1.6, 7), (-3, -1.6, 7)], .25, '#e8d4a4', 'cloth', bevel=.05); leaf(s, (-.8, 2), 62, 5, 1.5, GREEN, y=-2.2)
@shape
def tome2(s, m): book(s, m, '#7c4a34', corner='#ead6a8', clasp='#ead6a8'); [s.tube([(x, -1.8, 7.4), (x + .5, -1.8, 4), (x - .6, -1.8, .6)], [.2, .6, .15], '#e86048', 'glow', 8, 3) for x in (-2, 0, 2)]
@shape
def tome3(s, m): book(s, m, '#2f8c64', clasp='#e8b84a'); s.gem((-.2, -1.8, 1.2), 1.9, 5.8, '#a8f4cc')
@shape
def tome4(s, m): book(s, m, '#3c80ac', corner='#d8e4f0', clasp='#d8e4f0'); drop(s, (-.2, 3.4), 1.9, '#98e4f8', -1.9)
@shape
def tome5(s, m): book(s, m, '#7a5030', corner=None); s.gem((-.2, -1.8, 1.4), 1.8, 5.4, '#ffb838'); [s.tube([(d * 5, -1.8, 4 + d * 5.4), (d * 2.6, -2, 4 + d * 3.6), (d * 3, -2, 4), (d * 1.4, -2, 4 - d * 3.2)], [.9, .75, .6, .2], '#5c3820', 'wood', 8) for d in (-1, 1)]; leaf(s, (-3.4, 8.8), 60, 3.8, 1.4, LEAF, y=-2.4)
@shape
def tome6(s, m): book(s, m, '#a8302c'); maple(s, (0, 4), 4.4, '#ffa840', y=-1.9)
@shape
def tome7(s, m): book(s, m, '#2c3a7c', corner='#e8c868'); crescent(s, (-.2, 4), 2.9, 1.2, Sub(G, ('gold', '#fff0b0')), 60, 300, y=-1.9, mat='glow', cols=('#fff6d0', '#ffe898', '#f0cc68', '#fff6d0')); star(s, (1.8, 5.6), 1.3, '#ffffff', y=-1.9)
@shape
def tome8(s, m): book(s, m, '#6c7688', corner='#c8a058', mat='stone'); [rune(s, (x, z), 1.3, m.glow[1], k, -1.9) for k, (x, z) in enumerate(((-2.2, 7.4), (2., 4), (-2., .8)))]
@shape
def tome9(s, m): book(s, m, '#ece4d0', clasp='#e8b84a', spine='#4fa060'); star(s, (-.2, 4), 3.4, '#ffd860', y=-1.9, n=8, k=.5, mat='gold'); s.ball((-.2, -2.2, 4), 1.2, '#6ce0a0', 'gem', 12)
@shape
def tome10(s, m): book(s, m, '#2f6c54', corner='#a8d8ff', mat='scale'); s.ball((-.2, -1.6, 4), 2.6, '#ffb838', 'gem', 16, (1.15, .5, .8)); s.ball((-.2, -2.8, 4), 1.2, '#2c1810', 'dark', 10, (.35, .3, 1.5)); [horn(s, [(d * 2.6, 7.8, -1.8), (d * 4.4, 9, -1.8), (d * 4.4, 11.8, -1.8)], .95, m.trim[1]) for d in (-1, 1)]; [s.gem((x, -.6, 11), .8, 3 + (x == 0) * 1.2, m.main[1], (x * .15, 0, 1)) for x in (-1.6, 0, 1.6)]
for i, k in enumerate(('wood', 'fang', 'jade', 'mist', 'amber', 'maple', 'moon', 'rune', 'holy', 'prism')): item(f'tome{i + 1}', eval(f'tome{i + 1}'), k, held=.62, tilt=10, spin=0, turns=(8, -16, 0))

# ---- 双剣。アイコンは交差した2本、手に持つ絵は1本 ----
def pair(fn):
    def f(s, m, two=False):
        if not two: return fn(s, m, 1)
        for a, y in ((38, 1.6), (-38, -1.6)):
            n = len(bpy.context.scene.objects); fn(s, m, 1 if a > 0 else -1); M = Matrix.Translation((-a / 38 * 5.4, y, -3)) @ Matrix.Rotation(math.radians(a), 4, 'Y')
            for o in list(bpy.context.scene.objects)[n:]: o.data.transform(M)
    f.__name__ = fn.__name__; return shape(f)
import bpy
from mathutils import Matrix
def short(s, m, gem=None, w=2.4, trim=None): grip(s, -3.2, 1.2, .85, m, 4); s.ball((0, 0, -3.8), 1.1, trim or m.trim[1], m.trim[0], 10); s.tube([(-w, 0, 1.8), (0, 0, 1.4), (w, 0, 1.8)], [.65, 1.05, .65], trim or m.trim[1], m.trim[0], 10, 4); (gem and s.ball((0, -1, 1.5), .75, gem, 'gem', 8))
@pair
def twin1(s, m, d): short(s, m); edge_blade(s, [(0, 1.8), (0, 8), (0, 14.4)], [1.35, 1.45, 0], .7, m)
@pair
def twin2(s, m, d): short(s, m); edge_blade(s, [(0, 1.8), (d * 1., 7), (-d * 1.6, 14)], [1.5, 1.7, 0], .8, m)
@pair
def twin3(s, m, d): short(s, m, '#ffd060'); edge_blade(s, [(0, 1.8), (0, 9.6), (0, 14.6)], [1.1, 2., 0], .8, m)
@pair
def twin4(s, m, d): short(s, m, '#58c8e8'); edge_blade(s, [(0, 1.8), (d * .7, 6), (-d * .5, 10), (d * .2, 15)], [1.2, 1.5, 1.3, 0], .7, m)
@pair
def twin5(s, m, d): short(s, m); edge_blade(s, [(0, 1.8), (0, 8), (0, 14.4)], [1.6, 1.8, 0], .8, m); leaf(s, (d * 1.2, 1.8), 90 - d * 62, 4.2, 1.4, LEAF)
@pair
def twin6(s, m, d): short(s, m); edge_blade(s, [(0, 1.8), (d * .9, 8), (-d * 1.4, 14.6)], [1.3, 1.9, 0], .7, m); maple(s, (0, 1.7), 2.9, '#ffa840')
@pair
def twin7(s, m, d): short(s, m, '#fff0b0'); edge_blade(s, [(0, 1.8), (d * 2.2, 6.4), (d * 1.8, 11), (-d * 1.4, 15)], [1.1, 1.6, 1.4, 0], .7, m)
@pair
def twin8(s, m, d): short(s, m, m.glow[1]); flat(s, (0, 0, 7.6), [(-1.8, -5.6), (1.8, -5.6), (1.8, -1), (1.3, 0), (1.8, 1), (1.6, 4), (d * .3, 7), (-1.8, 4)], m.main[1], 'stone', .8, .24, 1.45); rune(s, (0, 5.2), .95, m.glow[1], 0); rune(s, (0, 9), .95, m.glow[1], 2)
@pair
def twin9(s, m, d): short(s, m, '#6ce0a0'); [leaf(s, (q * 1., 1.8), 90 - q * 48, 4.8, 1.3, '#ffffff', mat='leaf') for q in (-1, 1)]; edge_blade(s, [(0, 1.8), (0, 8), (0, 15)], [1.1, 1.5, 0], .7, m, cols=('#ffffff', '#f8f0dc', '#dccca4', '#fff0b8'))
@pair
def twin10(s, m, d): short(s, m, '#ffd060'); edge_blade(s, [(0, 1.8), (d * 1.6, 7), (d * .6, 11.4), (-d * 2.6, 15)], [1.4, 2.1, 1.6, 0], .8, m); [horn(s, [(q * 1.4, 1.8), (q * 2.8, 3), (q * 2.6, 5)], .8, m.trim[1]) for q in (-1, 1)]
for i, k in enumerate(('iron', 'fang', 'jade', 'mist', 'amber', 'maple', 'moon', 'rune', 'holy', 'prism')): item(f'twin{i + 1}', eval(f'twin{i + 1}'), k, held=.8, tilt=0, only=dict(two=True))

# ---- 大鎌。刃は左へ伸びる ----
def scy(fn):
    def f(s, m, a=-12): global LOW; LOW = a; fn(s, m)
    f.__name__ = fn.__name__; return shape(f)
def handle(s, m, col, mat='wood', top=15.6): s.tube([(.6, 0, LOW), (-.6, 0, LOW * .45), (.5, 0, 4), (0, 0, top)], [.8, .85, .85, .9], col, mat, 10, 4); s.ball((.6, 0, LOW - .3), 1.2, m.trim[1], m.trim[0], 10); s.lathe([(.9, -1.1), (1.5, -.6), (1.5, .6), (.9, 1.1)], m.trim[1], m.trim[0], (0, 0, top - .4), n=12); [s.lathe([(.8, 0), (1.15, .3), (.8, .6)], m.grip[1], 'leather', (0, 0, z), (.15, 0, 1), 10) for z in np.arange(-1.6, 1.8, .9)]
def sickle(s, m, L=12, w=2., z=15, drop_=7.4, rise=3.2, **o): w *= 1.35; edge_blade(s, [(1.6, z - .4), (-L * .35, z + rise), (-L * .75, z + rise * .2), (-L, z - drop_)], [w * .7, w, w * .85, 0], .8, m, both=False, sub=6, **o)
@scy
def scythe1(s, m): handle(s, m, '#9a6a3c'); sickle(s, m)
@scy
def scythe2(s, m): handle(s, m, '#6a4030'); sickle(s, m, w=2.2); [s.tube([(x, -.9, z), (x + .6, -.9, z + 1.4)], .28, '#c8a878', 'dark', 6, 2) for x, z in ((-2.4, 16.2), (-5, 16.4), (-7.6, 14.8))]; horn(s, [(1, 15), (3.4, 15.8), (4.6, 18)], 1.1, '#a8443c')
@scy
def scythe3(s, m): handle(s, m, '#8a5a38'); sickle(s, m, w=2.3); s.gem((0, -1.4, 13.6), 1.2, 3., '#ffd060')
@scy
def scythe4(s, m): handle(s, m, '#d8e0e8', 'bone'); sickle(s, m, 13, 1.9); edge_blade(s, [(-1, 11.4), (-4.4, 12.8), (-8, 9)], [.4, 1., 0], .4, m, y=-.6, mat='glow', cols=('#e8fffc', '#a8ece8', '#78ccd4', '#e8fffc')); drop(s, (2.6, 15), 1.1, '#58b8e8')
@scy
def scythe5(s, m): handle(s, m, '#7a5030'); sickle(s, m, w=2.4); leaf(s, (1, 15.6), 40, 4.6, 1.5, LEAF); leaf(s, (.8, 7), 10, 4, 1.4, GREEN); s.ball((-3, -1, 17), .6, '#fff2b0', 'glow', 8); s.ball((-7, -1, 16), .5, '#fff2b0', 'glow', 8)
@scy
def scythe6(s, m): handle(s, m, '#5c3430'); sickle(s, m, w=2.3); maple(s, (.4, 15.4), 3.4, '#ffa03c', d=50); maple(s, (-9.4, 6.6), 1.9, '#f0702c', d=200)
@scy
def scythe7(s, m): handle(s, m, '#344080', 'metal'); crescent(s, (-5.4, 11.4), 6.6, 2.2, m, 20, 190, cols=('#c4d8ff', '#5c78d0', '#34488c', '#fff0b0')); s.ball((-.2, -1, 15.4), 1.5, '#fff0b0', 'glow', 12); star(s, (-5, 11), 1.6, '#fff6c8')
@scy
def scythe8(s, m): handle(s, m, '#5c5468'); edge_blade(s, [(1.8, 14.4), (-4, 17.6), (-8.6, 15), (-11.6, 7.8)], [2.1, 3., 2.4, .3], 1., m, both=False, sub=2, mat='stone'); [rune(s, (x, z), 1., m.glow[1], k) for k, (x, z) in enumerate(((-1.6, 15.8), (-5, 16.6), (-8.2, 14.6)))]; s.gem((-12.4, 0, 6), .8, 1.9, m.edge[1], (.3, 0, 1), 5, 'stone')
@scy
def scythe9(s, m): handle(s, m, '#ece4cc'); sickle(s, m, 12.4, 1.8, cols=('#ffffff', '#f8f0dc', '#dccca4', '#e8b84a')); wing(s, (.8, 15), 70, 7, '#ffffff', 4, 1, y=.6, w=1.3, step=26); s.gem((0, -1.5, 13.8), 1.1, 2.8, '#6ce0a0')
@scy
def scythe10(s, m): handle(s, m, '#3c7050', 'scale'); sickle(s, m, 12.6, 2.4); [horn(s, [(.6, 15.4 + k), (3 + k, 16.4 + k), (3.6 + k * 1.4, 19.4 + k)], 1.1, m.trim[1]) for k in (0, 1)]; s.ball((0, -1, 15), 1.6, '#ffb838', 'gem', 12); s.ball((0, -2.4, 15), .6, '#2c1810', 'dark', 8, (.5, .4, 1.6)); [s.gem((x, 0, z), .8, 3., '#e8f8ff', (-.2, 0, 1)) for x, z in ((-3.4, 17.6), (-6.4, 17.2))]
for i, k in enumerate(('iron', 'fang', 'jade', 'mist', 'amber', 'maple', 'moon', 'rune', 'holy', 'prism')): item(f'scythe{i + 1}', eval(f'scythe{i + 1}'), k, held=.7, tilt=28, only=dict(a=-3.6))
