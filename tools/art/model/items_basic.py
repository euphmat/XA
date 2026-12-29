# 素材のアイコン（各領域の基本の素材）。部品は items_materials.py と共通
import math
import numpy as np
from kit3 import *
from item import shape, item, Clay
from gear_parts import flat, leaf, star, disc, ringx, horn, wing
from items_materials import plain, hide, rock, roots, glint, shine, HIDE, WHITE

pol = lambda r, a: (r * math.cos(math.radians(a)), r * math.sin(math.radians(a)))
def moss(s, L, cols=('#6cb44c', '#8cd464', '#4c8c3c'), y=-1.6, r=1.7):
    for i, (x, z) in enumerate(L): s.ball((x, y, z), r * (.8 + (i * 7 % 5) * .1), cols[i % len(cols)], 'leaf', 9, (1, .6, .75))
@shape
def fang(s, m):
    """根元に毛皮の残る、太い牙"""
    horn(s, [(3.4, 5.6), (4, 1), (1.6, -4), (-4.6, -8.4)], 3.7, m.main[1], WHITE, n=14); s.lathe([(3.4, -.9), (4.6, .2), (4.2, 1.6), (2.4, 2.4), (0, 2.6)], '#a84c54', 'cloth', (3.3, 0, 6), (.04, 0, 1), 14)
    for i in range(6): a = i / 6 * 2 * math.pi; s.ball((3.3 + math.cos(a) * 3.4, -1 + math.sin(a) * 2.4, 7.6), 1.5, '#8c98a4' if i % 2 else '#b4c0c8', 'fur', 9, (1, .8, 1.1))
    shine(s, 1.6, 0, 3.4, -4.2)
@shape
def mosshide(s, m):
    """苔と若葉の付いた毛皮"""
    hide(s, m.main[1], m.edge[1]); moss(s, [(-6.4, 4.6), (-3, 5.6), (.4, 6.6), (4, 4.6), (7, 4.8), (-6.4, -5.4), (6.2, -5.8), (0, -4.8), (-2.4, 2.4), (3, 1)]); leaf(s, (-.6, 6.8), 60, 5, 1.8, '#a0e070', -3); leaf(s, (-1, 6.8), 125, 4.4, 1.6, '#6cc058', -3.2); [s.ball((x, -3.4, z), .7, '#fff0c0', 'glow', 8) for x, z in ((-5, -2.4), (4.6, -3.4))]
@shape
def beetleshell(s, m):
    """翡翠色の甲殻。中央の合わせ目から左右へ開く"""
    for d in (-1, 1):
        s.lathe([(0, -7.8), (3, -7), (5.8, -3.6), (6.6, 1), (5, 5), (0, 6.6)], m.main[1], 'shell', (d * 2.1, 0, -.6), (d * .16, 0, 1), 18)
        for z, w in ((3.2, 3), (.2, 3.8), (-2.8, 3)): s.tube([(d * 1.6, -6.3, z - .4), (d * (1.6 + w * .6), -6, z + .5), (d * (1.6 + w), -4.6, z - .2)], [.5, .6, .3], m.edge[1], 'shell', 8, 3)
    s.tube([(0, -5.6, 5.4), (0, -6.8, 0), (0, -5.2, -7)], [.7, .8, .5], '#0c4c44', 'dark', 8, 4); s.lathe([(3, -1.6), (5.2, 0), (4, 1.8), (0, 2.4)], m.dark[1], 'shell', (0, -.6, 6), (0, -.25, 1), 16); [s.tube([(d * 1.6, -1, 7.6), (d * 3.6, -1, 9.4), (d * 2.6, -1, 11)], [.9, .8, .2], '#e8b84a', 'gold', 8, 4) for d in (-1, 1)]
    shine(s, -4.6, 2.4, 2.6, -6.4)
@shape
def maskshard(s, m):
    """割れた石の面。片目だけが光る"""
    flat(s, (0, 0, 0), [(-6.8, 7), (-1, 8.6), (3.4, 7.4), (1.6, 4), (4.6, 1.6), (2.2, -1.6), (4, -5), (-.6, -8.4), (-5, -5), (-7.4, 0)], m.main[1], 'stone', 2, .4, 1.2); flat(s, (0, -2.2, 0), [(-6, 5.6), (-1.6, 6.8), (1, 4.6), (-5.6, 3.6)], m.edge[1], 'stone', .5, .2, 1); flat(s, (0, -2.2, 0), [(-.6, 3), (1.4, 1), (.4, -2.4), (-1.6, -2.4)], m.edge[1], 'stone', .6, .2, 1)
    s.ball((-3.8, -2.3, 1.4), 2, '#241c30', 'dark', 12, (1, .4, .8)); s.ball((-3.8, -3, 1.4), 1, '#58f0c8', 'glow', 10); s.tube([(-4.6, -2.4, -4.4), (-2.2, -2.6, -4.8), (.6, -2.4, -4.2)], [.4, .6, .4], '#3c3848', 'dark', 8, 3); moss(s, [(-6, 6.6), (-3.6, 7.8), (-6.8, 4.4)], y=-2, r=1.4)
    rock(s, (6.8, -1, 4.6), 1.9, m.main[1], 3); rock(s, (7.2, -1, -3), 1.5, m.dark[1], 5); s.tube([(-1, -2.4, 8), (-.2, -2.5, 5.4), (-1.6, -2.6, 3.4)], [.35, .4, .2], '#4c4858', 'dark', 6, 3)
@shape
def frogskin(s, m):
    """斑の残る、水蛙の皮"""
    hide(s, m.main[1], m.edge[1], 'scale'); [s.ball((x, -1.6, z), r, c, 'gem', 12, (1, .5, .85)) for x, z, r, c in ((-2.4, 3.4, 1.7, '#e8e060'), (2.6, 1.6, 1.4, '#c4e85c'), (-1.6, -1.6, 1.5, '#c4e85c'), (2.4, -3.4, 1.7, '#e8e060'), (0, 6.2, 1.1, '#c4e85c'), (-6.4, 4.6, 1.1, m.dark[1]), (6.2, 4.4, 1.1, m.dark[1]), (-6, -5.2, 1.1, m.dark[1]), (5.8, -5.2, 1.1, m.dark[1]))]; [s.ball((x, -3.4, z), .55, WHITE, 'glow', 8) for x, z in ((-3, 4), (2.2, 2.2), (1.9, -2.8))]
@shape
def lotuspod(s, m):
    """実の詰まった蓮の花托と、開いた花弁"""
    for a, c in ((198, m.edge[1]), (342, m.edge[1]), (166, '#ffd4e4'), (14, '#ffd4e4'), (232, '#e07ca8'), (308, '#e07ca8')): x, z = pol(4.4, a); leaf(s, (x * .5, -2 + z * .4), a, 9, 2.8, c, .8 if a in (166, 14) else -1.4, 'silk')
    s.lathe([(1.2, -5), (2, -4), (4.4, 0), (6, 3), (5.4, 4.2), (0, 4.6)], m.main[1], 'leaf', (0, -.4, 0), (0, -.38, 1), 20)
    for x, z in ((0, 4.6), (-3, 4), (3, 4), (-1.6, 2.6), (1.8, 2.6), (-1.6, 5.8), (1.8, 5.8)): s.ball((x, -4.4 - (5.6 - z) * .4, z), 1, '#2c5c34', 'dark', 10, (1.1, .5, .8)); s.ball((x, -5.2 - (5.6 - z) * .4, z), .62, '#fff0b0', 'bone', 8)
    s.tube([(0, 0, -4.4), (.4, 0, -7), (-.6, 0, -9.2)], [1.3, 1, .9], '#4c8c4c', 'leaf', 10, 4)
@shape
def crocscale(s, m):
    """霧鰐の、三段に尖る背の鱗"""
    for i, (x, z, k, c) in enumerate(((0, 3, 1.1, m.main[1]), (-4.6, -1, .84, m.main[1]), (4.6, -1, .84, m.dark[1]), (0, -4.2, .94, m.edge[1]))):
        P = [(0, 6 * k), (3.6 * k, 2 * k), (3.8 * k, -2.4 * k), (0, -4.8 * k), (-3.8 * k, -2.4 * k), (-3.6 * k, 2 * k)]; y = -i * .9; flat(s, (x, y, z), P, c, 'scale', 1, .3, 1.6); flat(s, (x, y - 1.3, z), [(0, 5 * k), (.9 * k, 0), (0, -3.4 * k), (-.9 * k, 0)], '#d4fff0', 'scale', .8, .2, 2)
    [s.ball((x, -4, z), r, '#c8f0f4', 'glow', 8, (1.6, .5, .6)) for x, z, r in ((-7, -6.6, .8), (6.6, -6.8, .9), (7.6, 4.4, .7))]
@shape
def flywing(s, m):
    """蜻蛉の、透ける二枚の翅"""
    for a, L, w, y in ((52, 16.6, 3.1, .4), (16, 13.6, 2.9, -.8)):
        d = np.array(pol(1, a)); q = np.array([-d[1], d[0]]); o = np.array([-6.4, -5.8]); P = [(t, w * math.sin(min(1, t * .86 + .1) * math.pi) ** .6) for t in np.linspace(0, 1, 9)]; pts = [tuple(o + d * L * t + q * v) for t, v in P] + [tuple(o + d * L * t - q * v * .8) for t, v in P[::-1]]
        flat(s, (0, y, 0), pts, m.main[1], 'glass', .4, .1, 1.2); vein = lambda t, v: (float((o + d * L * t + q * v)[0]), y - 1, float((o + d * L * t + q * v)[1]))
        s.tube([vein(0, 0), vein(.5, .3), vein(.97, 0)], [.7, .5, .3], '#2c5c8c', 'shell', 8, 3); [s.tube([vein(t, .2), vein(t + .13, v)], [.4, .25], '#4c8cb4', 'shell', 6, 2) for t in (.2, .38, .56, .72) for v in (w * .8, -w * .62)]; s.ball(vein(.86, w * .3), 1, '#e85048', 'gem', 10, (1.3, .5, .8))
    s.ball((-6.8, -.6, -6.4), 1.9, '#2c7c5c', 'shell', 12)
@shape
def ambersilk(s, m):
    """琥珀色の糸を巻いた、木の糸巻き"""
    s.lathe([(4.6, -5.8), (5, -3), (5.4, 0), (5, 3), (4.6, 5.8)], m.main[1], 'silk', (0, 0, 0), (0, -.12, 1), 20)
    for i in range(9): z = -5.2 + i * 1.3; s.lathe([(5.0 + .4 * math.cos(z * .28), -.3), (5.5 + .4 * math.cos(z * .28), 0), (5.0 + .4 * math.cos(z * .28), .3)], m.edge[1] if i % 2 else m.main[1], 'silk', (0, 0, z), (.12, -.12, 1), 20)
    for z in (-7, 7): s.lathe([(0, -1), (6.4, -1), (6.8, 0), (6.4, 1), (0, 1)], '#9c6c44', 'wood', (0, 0, z), (0, -.12, 1), 20)
    s.tube([(5, -2, 2), (8.4, -2, -.6), (7, -2.4, -4.6), (9, -2, -8)], [.5, .45, .4, .25], m.edge[1], 'silk', 8, 5); shine(s, -2.6, .6, 4, -6.4)
@shape
def oldcore(s, m):
    """石の環に収まる、光る核"""
    s.lathe([(5.4, -1.6), (8.4, -1.4), (8.8, 0), (8.4, 1.4), (5.4, 1.6)], m.main[1], 'stone', (0, 0, 0), (0, -1, .1), 8); [flat(s, (*[v for v in (pol(7.2, 22.5 + i * 45)[0], -2, pol(7.2, 22.5 + i * 45)[1])],), [(-.9, -.9), (.9, -.9), (.9, .9), (-.9, .9)], '#58e8c0' if i % 2 else '#5c6470', 'glow' if i % 2 else 'stone', .4) for i in range(8)]
    s.ball((0, -1, 0), 4.6, m.edge[1], 'gem', 18); s.ball((-.9, -4.2, 1), 2, '#c8fff0', 'glow', 12, (1, .5, 1)); moss(s, [(-5.6, 6.2), (-7.2, 4.2), (-3.6, 7.4)], y=-1.8, r=1.3); leaf(s, (5, -6.6), 330, 4.6, 1.7, '#7cd058', -2.4); leaf(s, (5, -6.6), 280, 3.6, 1.4, '#4ca048', -2.6)
@shape
def runestone(s, m):
    """月の紋を刻んだ、祭殿の石板"""
    flat(s, (0, 0, 0), [(-6.6, 7), (-2, 8.4), (5.4, 7.8), (6.8, 3), (6.2, -5.8), (3, -8.2), (-5.6, -7.6), (-7.2, -2)], m.main[1], 'stone', 1.8, .4, 1.1); from item import Sub
    from gear_parts import crescent
    crescent(s, (0, -.4), 4.6, 1.1, plain(('glow', '#7cc4ff'), ('glow', '#d8f0ff')), 130, 410, y=-2.6); star(s, (0, 1.4), 2, WHITE, -3, 4, .3); [s.tube([(x, -2.4, -6.4), (x + 1.2, -2.4, -5.4)], [.35, .35], '#7cc4ff', 'glow', 6, 2) for x in (-3.4, -.6, 2.2)]
    s.tube([(5.4, -2, 7), (3.4, -2.1, 5), (4.4, -2.2, 3)], [.4, .4, .2], '#4c5468', 'dark', 6, 3); rock(s, (7.6, -1, -6.6), 1.5, m.main[1], 2)
@shape
def goldmane(s, m):
    """翠の紐で束ねた、獅子の金の鬣"""
    for i, a in enumerate((168, 146, 124, 104, 84, 64, 42, 18)):
        x, z = pol(1, a); L = 12.6 - abs(i - 3.5) * .9; s.tube([(x * 1.2, .2 * (i % 2), -3.6), (x * 4.4, -.8 * (i % 2), -3.6 + z * L * .5 + 1), (x * 7.8 + math.sin(i) * .8, -1 * (i % 2), -3.6 + z * L + 1.4)], [1.5, 2, .2], m.main[1] if i % 2 else m.edge[1], 'hair', 10, 6)
    for i, a in enumerate((236, 262, 288, 310)): x, z = pol(1, a); s.tube([(x, -.4, -5), (x * 3.6, -.6, -5 + z * 3.4)], [1.5, .3], m.dark[1] if i % 2 else m.main[1], 'hair', 10, 4)
    s.lathe([(2.4, -1.5), (3.3, 0), (2.4, 1.5)], '#3cc08c', 'cloth', (0, 0, -4.2), (0, -.1, 1), 16); s.gem((0, -3.6, -4.2), 1.1, 2.8, '#c8ffe4', (0, 0, 1), 6)

for id, fn, sub, o in (
    ('fang', fang, plain(('horn', '#f0e4c8'), ('horn', '#ffffff')), {}),
    ('mossfur', mosshide, plain(('fur', '#7c8c5c'), ('fur', '#b4c088'), ('fur', '#4c6440')), {}),
    ('shell', beetleshell, plain(('shell', '#2c9c80'), ('shell', '#8cf0c8'), ('shell', '#1c6c64')), {}),
    ('shard', maskshard, plain(('stone', '#98a0a8'), ('stone', '#c8d0d0'), ('stone', '#6c7480')), {}),
    ('frogskin', frogskin, plain(('scale', '#3ca478'), ('scale', '#7cd4a0'), ('scale', '#247c64')), {}),
    ('lotus', lotuspod, plain(('leaf', '#5cac5c'), ('silk', '#f49cc0')), {}),
    ('mistscale', crocscale, plain(('scale', '#4c9c98'), ('scale', '#7cccc0'), ('scale', '#2c6c78')), {}),
    ('wing', flywing, plain(('glass', '#b4e4f8'), ('glass', '#ffffff')), {}),
    ('silk', ambersilk, plain(('silk', '#f0a83c'), ('silk', '#ffe08c')), dict(tilt=16)),
    ('relic', oldcore, plain(('stone', '#8c94a0'), ('gem', '#2cc8a0')), {}),
    ('rune', runestone, plain(('stone', '#8c98b4'), ('stone', '#b4c0d8')), {}),
    ('goldmane', goldmane, plain(('hair', '#f0b438'), ('hair', '#ffdc78'), ('hair', '#b87828')), {}),
): item(id, fn, sub, **{**dict(tilt=0), **o})
