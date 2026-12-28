# 既存の4職業（剣士、盾兵、術師、薬師）の髪と服
import math
import numpy as np
from kit3 import *
from hero import hero

SKIN = '#ffd6b0'
HAIR = dict(red=('#6d2a1c', '#b8502a', '#ee8f45'), brown=('#4a3524', '#7d5a38', '#b58a55'), pale=('#54608a', '#8f9fc6', '#d5def2'), gold=('#a8683a', '#e0a955', '#ffe39a'), dark=('#2c1c24', '#543440', '#8a5a62'), silver=('#6f7684', '#a9b1ba', '#e6eaea'), navy=('#1c2338', '#35426a', '#6478a8'), rose=('#6a2440', '#b04a6a', '#ee90a0'))
CLOTH = dict(blue=('#1d3566', '#3463a8', '#6fa3dc'), green=('#1f4a3c', '#3b7f5c', '#79b980'), purple=('#3a1f52', '#6b3a86', '#a569b4'), jade=('#235548', '#3f8f6e', '#86cf97'), red=('#5a1a26', '#a5343c', '#e2705e'), teal=('#16464e', '#2b8088', '#74c4bc'), ochre=('#6b431c', '#b27c34', '#e6bd6c'))
def look(hair, cloth, style=0, eye='#3a6ab0'): return dict(hair=HAIR[hair], cloth=CLOTH[cloth], style=style, eye=eye)

def spiky(b, h, style=0):
    """剣士の髪。0 は後ろへ流れる短い髪、1 は首の後ろで束ねた長い髪、2 は片目に掛かる長めの髪"""
    side = [((.6, y * 4.2, 2.4), (.9, y * 5.1, 0), (1.2, y * 4.9, -2.6), .95) for y in (-1, 1)]
    if style == 1:
        b.hair(h, [((2.4, y, 4), (4.6, y * 1.3 - .6, 3), (5.1, y * 1.45 - .9, .8 + d), 1.05) for y, d in ((-2.8, -.8), (-1, .2), (1, -.3), (2.8, -1))] + side + [((-2.8, y, 3.6), (-5, y * 1.1, 2.4), (-5.6, y * .7, -.6), 1.4) for y in (-2.6, -.8, 1, 2.8)])
        t = b.h(-5.4, .2, -1.2); f, q = b.sw; b.s.ball(t, 1, '#d83e42', 'cloth', 8); b.s.tube([t, t + V3(-2 - f * 2, .3 + q, -1.6 + f), t + V3(-2.6 - f * 5, .5 + q * 3, -6 + f * 3.4), t + V3(-2 - f * 8, .3 + q * 5, -9.6 + f * 6.4)], [1.05, 1.6, 1.3, .15], [h[1], h[2], h[1]], 'hair', 9, 7); return
    if style == 2:
        b.hair(h, [((2, 1.8, 4.6), (4.8, .4, 3.2), (5.4, -1.8, -.4), 1.15), ((2, .4, 4.7), (4.7, -1.4, 3), (5, -3.8, -1.6), 1.1), ((2.2, 2.6, 3.8), (4.4, 3.4, 2.2), (4.7, 3.7, -.6), 1.05), ((1.4, -1, 4.6), (3.4, -3.6, 3), (3.6, -4.9, -1.8), 1.05)] + [((.2, y * 4.3, 2), (.2, y * 5.3, -1.4), (.4, y * 4.7, -5.4), 1.15) for y in (-1, 1)] + [((-3.4, y, 2.2), (-5.6, y * 1.15, -.4), (-6.2 - abs(y) * .1, y * 1.2, -6), 1.35) for y in (-3.2, -1.2, .8, 2.8)] + [((-2, y, 4.4), (-4.4, y * 1.4, 4.4), (-6.8, y * 1.7, 2.6), 1.05) for y in (-1.6, 1.4)]); return
    b.hair(h, [((2.6, y, 3.6), (4.6, y * 1.15, 2.6), (5.2, y * 1.25 + d, .1 + e), .95) for y, d, e in ((-3, -.3, -.6), (-1.5, .4, .3), (.2, -.5, .5), (1.8, .5, .2), (3.2, .5, -.6))] + side + [((-1, y, 4.2), (-3.4, y * 1.3, 5.8), (-6.2, y * 1.7, 5.6 - abs(y) * .5), 1.15) for y in (-2.6, 0, 2.6)] + [((-3.6, y, 2), (-5.9, y * 1.1, 1.4), (-7.4, y * 1.3, -.2 - abs(y) * .2), 1.2) for y in (-3, -1, 1.2, 3.2)] + [((-3.6, y, -1), (-5.4, y * 1.1, -2.4), (-6, y * 1.2, -4.6), 1.1) for y in (-2.8, -.9, 1, 2.9)] + [((.8, y, 4.3), (2.2, y * 1.2, 5.7), (3.6, y * 1.4, 5.4), .9) for y in (-1.6, 1)])

@hero([look('red', 'blue', eye='#2f6ab8'), look('dark', 'green', 1, '#7a5a2a'), look('silver', 'purple', 2, '#8a3a5a')])
def swordsman(s, b, o):
    """剣士。跳ねた髪、赤いスカーフ、金の縁取りの上着、片側の肩当て"""
    d, m, l = o['cloth']; gold, lea = '#e8b84a', '#6a3f2a'
    b.face(SKIN); b.eyes(o['eye']); spiky(b, o['hair'], o['style']); b.legs('#e6dcc4', lea, top=.62, cuff='#a8683a'); b.torso(m); b.arms(m, '#7a4a30', '#8a5636')
    c = b.on(b.W); c.ring((0, 0, .5), 2.25, .42, '#7a4526', mat='leather', group=7); c.box((2.5, 0, .5), (.35, .75, .6), gold, .15, mat='gold', group=8); c.pop(); b.skirt(m, 3, (2.3, 3.4), open_=40, hem=gold)
    c = b.on(b.B); c.ball((.2, 3.3, 2.1), (1.9, 1.7, 1.5), '#c8d4e0', mat='steel', group=9, k=.2); c.ring((.2, 3.5, 1.4), 1.6, .3, gold, rx=-20, mat='gold', group=10); c.pop()
    red = '#c8323c'; c = b.on(b.B); c.ring((.1, 0, 2.6), 2.1, 1.0, red, ry=-6, mat='cloth', group=11); c.pop(); f, q = b.sw
    for y, L in ((1.2, 7.4), (-.4, 6)): e = b.t(-2, y, 2.4); s.tube([e, e + V3(-1.8 - f * 1.4, y * .4 + q, -L * .42 + f * 2.2), e + V3(-1.6 - f * 5, y * .8 + q * 3, -L + f * 6)], [.95, 1.15, .5], [red, '#e8544a'], 'cloth', 7, 6)

@hero([look('brown', 'green', eye='#4a6a3a'), look('gold', 'blue', 1, '#3a7a9a'), look('dark', 'ochre', 2, '#6a4a2a')])
def guard(s, b, o):
    """盾兵。房飾りの兜、板金の鎧、左腕の大盾"""
    d, m, l = o['cloth']; st, ds, gold = '#b4c2d2', '#73839a', '#e8b84a'
    b.face(SKIN, ear=False); b.eyes(o['eye']); b.hair(o['hair'], [((2.4, y, 3), (4.7, y * 1.1, 1.8), (5.1, y * 1.2, .1), .85) for y in (-2.4, -.8, .9, 2.5)] + [((.8, y * 4.2, 1), (1, y * 4.9, -1.4), (1.3, y * 4.5, -3.6), .9) for y in (-1, 1)], shell=False)
    b.legs(ds, st, r=(1.6, 1.35, 1.2), mat='steel', bmat='steel', top=.95, cuff=gold); b.torso(st, m, (2.8, 3.2, 2.7), 'steel'); b.arms(ds, ds, st, r=(1.45, 1.25, 1.25), mat='steel')
    c = b.on(b.H); c.ball((-.4, 0, .7), (5.7, 5.7, 5.5), st, mat='steel', group=12, k=.3); c.ball((4.6, 0, -2.6), (4.4, 4.3, 4.1), ds, mat='steel', group=12, cut=True); c.ball((0, 0, -6.2), (8, 8, 3), ds, mat='steel', group=12, cut=True); c.ring((-.2, 0, .9), 5.6, .42, gold, ry=8, mat='gold', group=13); [c.ball((.3, y * 5.6, -.4), (1.3, .6, 1.3), gold, mat='gold', group=13) for y in (-1, 1)]; c.pop() # 兜
    f, q = b.sw; hue = [('#e8544a', '#c8323c', '#d83e42'), ('#7ab8f0', '#3a78c8', '#5a98e0'), ('#f8f0dc', '#c8b898', '#ece0c4')][o['style']]
    if o['style'] == 2: c = b.on(b.H); [(c.rod((-.4, y * 4.6, 2.6), (-.2, y * 7.4, 3.6), 1.15, .9, '#e8dcc0', mat='horn', group=21, k=.4), c.rod((-.2, y * 7.4, 3.6), (.9, y * 8.4, 7), .9, .2, '#fff6e0', mat='horn', group=21, k=.6), c.ring((-.4, y * 5.2, 2.8), 1.25, .35, gold, rx=70 * y, mat='gold', group=13)) for y in (-1, 1)]; c.pop()
    P0 = [b.h(x, 0, z) for x, z in (((3.4, 5.4), (0, 7), (-3.8, 6.2), (-7 - f * 2, 2.6 + f * 2)), ((-1, 5.8), (-2.4, 8), (-5.6, 6.4), (-7.4 - f * 3, .4 + f * 3)), ((-3, 4.8), (-5.2, 4.8), (-6.6, 2), (-7 - f * 3, -2.4 + f * 3)))[o['style']]]; s.tube(P0, [.8, 1.7, 1.9, .5], list(hue[:2]), 'fur', 9, 8); r = np.linspace(0, 1, 16)[:, None]; Q = np.array([P0[min(2, int(t * 3))] * (1 - (t * 3 - min(2, int(t * 3)))) + P0[min(2, int(t * 3)) + 1] * (t * 3 - min(2, int(t * 3))) for t in r[:, 0]]); s.tufts(np.repeat(Q, 3, 0) + s.R.randn(48, 3) * .5, np.tile((0, 0, 1.), (48, 1)), (-1, 0, .1), 2.8, .7, hue[2], lift=.5)
    c = b.on(b.B); [c.ball((0, y * 3.4, 2.1), (2.2, 1.8, 1.7), st, mat='steel', group=14, k=.2) for y in (-1, 1)]; [c.ring((0, y * 3.7, 1.2), 1.75, .3, gold, rx=-y * 22, mat='gold', group=15) for y in (-1, 1)]; c.box((2.7, 0, .2), (.35, 1.25, 1.5), m, .3, mat='cloth', group=16); c.pop()
    b.skirt(m, 3.4, (2.5, 3.6), hem=gold); c = b.on(b.W); c.ring((0, 0, .6), 2.5, .45, '#6a3f2a', mat='leather', group=7); c.pop()
    # 大盾
    h = b.ha['L'] + V3(.9, .7, -.2); n = unit(V3(.75, .62, .12) if b.p['eye'] != 'shut' else V3(.2, 1, 0)); u = unit(np.cross((0, 0, 1.), n)); v = np.cross(n, u); K = lambda k, z=0: [h + u * x * k + v * y * k + n * z for x, y in ((0, -5.6), (1.9, -3.8), (3.1, -.8), (3.3, 2.6), (3.1, 4.1), (0, 4.7), (-3.1, 4.1), (-3.3, 2.6), (-3.1, -.8), (-1.9, -3.8))]
    s.slab(K(1), .35, gold, 'gold', n, .06); s.slab(K(.84, .35), .3, m, 'steel', n, .1); s.slab([h + u * x + v * y + n * .8 for x, y in ((0, -2.6), (.62, -.4), (2.2, .4), (.62, 1.2), (0, 3.2), (-.62, 1.2), (-2.2, .4), (-.62, -.4))], .25, '#ffe08a', 'gold', n, .5)

@hero([look('pale', 'purple', eye='#7a4ac0'), look('rose', 'teal', 1, '#2a8a8a'), look('gold', 'red', 2, '#b04a2a')])
def mage(s, b, o):
    """術師。金の縁取りの頭巾、長い髪、裾の長い法衣"""
    d, m, l = o['cloth']; gold = '#f0c458'; h = o['hair']; f, q = b.sw
    b.face(SKIN, ear=False); b.eyes(o['eye']); b.hair(h, [((2.4, y, 3.2), (4.7, y * 1.1, 1.9), (5, y * 1.25, -.3), .95) for y in (-2.6, -1, .8, 2.6)] + [[((1.6, y * 3.9, 1), (2.6, y * 4.5, -3.4), (2.7, y * 3.7, -9.4), 1.25) for y in (-1, 1)] + [((1, y * 4.2, 0), (1.4, y * 4.7, -4), (1.1, y * 4.3, -8), 1.1) for y in (-1, 1)], [((1.4, y * 4, 1), (2.4, y * 4.9, -1), (2.9, y * 3.9, -3.6), 1.3) for y in (-1, 1)] + [((.8, y * 4.3, 0), (1.2, y * 5.2, -2), (1.9, y * 4.6, -4.8), 1.2) for y in (-1, 1)], [((1.6, y * 3.9, 1), (2.8, y * 4.8, -2), (2.4, y * 4.4, -5), 1.2) for y in (-1, 1)]][o['style']], shell=False)
    if o['style'] == 2: [s.ball(b.h(2.5 + .25 * (i % 2) - i * f * .5, y * (4.4 - i * .12) + i * q * .3, -4.6 - i * 1.5), 1.15 - i * .1, h[1 + (i % 2)], 'hair', 10) for y in (-1, 1) for i in range(4)]; [s.ball(b.h(2.5 - 4 * f * .5, y * 3.9 + 4 * q * .3, -10.4), .7, '#6ff0d8', 'cloth', 8) for y in (-1, 1)] # 三つ編み
    b.legs(d, '#4a2c3c', top=.5); b.torso(m); b.arms(m, SKIN, None, r=(1.3, 1.4, 1.9), glove=1.05); b.skirt(m, 6.2, (2.2, 4.4), hem=gold, sway=.7); b.skirt(l, 5.9, (2.3, 4.5), front=50, sway=.7)
    [b.c.ring(b.ha[k] - (b.ha[k] - b.el[k]) * .22, 1.75, .3, gold, *_d(b.ha[k] - b.el[k]), mat='gold', group=20 + (k == 'L')) for k in 'RL']
    c = b.on(b.H); c.ball((-.8, 0, .9), (5.8, 5.9, 5.7), m, mat='cloth', group=12, k=1.2); c.rod((-3, 0, 4.6), (-7.4 - f, q, 5.2 - f), 3, .5, m, mat='cloth', group=12, k=2.4); c.rod((-2.4, 0, -3), (-1.6, 0, -6), 4.6, 4.3, m, mat='cloth', group=12, k=2); c.ball((4.4, 0, -1.4), (4.6, 4.2, 5.1), d, mat='cloth', group=12, cut=True, k=.8); c.pop() # 頭巾
    A = np.linspace(-2.45, 2.45, 17); s.tube([b.h(2.9 - .5 * abs(math.sin(a)), 4.75 * math.sin(a), -.9 + 5.55 * math.cos(a)) for a in A], .42, gold, 'gold', 7, 3); s.gem(b.h(3.3, 0, 3.7), .75, 1.9, '#6ff0d8')
    c = b.on(b.B); c.ring((0, 0, 1.9), 2.9, .85, d, mat='cloth', group=17); c.pop(); s.gem(b.t(2.9, 0, .8), .7, 1.7, '#ff8ab0'); c = b.on(b.W); c.ring((0, 0, .7), 2.25, .4, gold, mat='gold', group=7); c.pop()

@hero([look('gold', 'jade', eye='#2f8a5a'), look('dark', 'blue', 1, '#3a5aa0'), look('navy', 'red', 2, '#8a3a4a')])
def healer(s, b, o):
    """薬師。結い上げた髪、肩掛け、白い前掛け、薬瓶の入った鞄"""
    d, m, l = o['cloth']; h = o['hair']; f, q = b.sw; wh = '#f8f2e2'
    b.face(SKIN); b.eyes(o['eye']); b.hair(h, [((2.6, y, 3.5), (4.8, y * 1.15, 2.2), (5.1, y * 1.3 + e, -.2), 1.) for y, e in ((-3, 0), (-1.4, .4), (.4, -.3), (2, .4))] + [((1.4, y * 4, 1.6), (2.2, y * 4.9, -1.4), (2.6, y * 4.1, -5), .9) for y in (-1, 1)])
    red = '#e2504c'
    if o['style'] == 1: # 左右で結んだ髪
        for y in (-1, 1): t = b.h(-1.8, y * 4.6, 3); s.ball(t, 1, red, 'cloth', 8); s.tube([t, t + V3(-1.6 - f, y * 2 + q, .4 + f), t + V3(-2.6 - f * 3, y * 2.8 + q * 2, -4 + f * 3), t + V3(-1.8 - f * 5, y * 2 + q * 4, -8.4 + f * 6)], [1.1, 1.8, 1.4, .2], [h[1], h[2], h[1]], 'hair', 9, 7)
    elif o['style'] == 2: # 肩の上で切り揃えた髪と、小花の髪飾り
        b.hair(h, [((-.4 - a * 3.4, y * (4.6 - a * 1.6), 1), (-.8 - a * 4.2, y * (5.6 - a * 1.8), -2.4), (-.2 - a * 4.2, y * (4.9 - a * 1.6), -5.8), 1.5) for y in (-1, 1) for a in (0, .5, 1)], shell=False); [s.ball(b.h(1.5 + .7 * math.cos(a), 4.3, 3 + .7 * math.sin(a)), .55, '#fff0f4', 'cloth', 7) for a in np.linspace(0, 5.03, 5)]; s.ball(b.h(1.5, 4.7, 3), .45, '#ffd04a', 'gold', 7)
    else:
        t = b.h(-4.6, .6, 3.4); s.tube([t, t + V3(-2.6 - f * 1.4, .4 + q, .6 + f), t + V3(-4 - f * 3.4, .6 + q * 2, -3.4 + f * 3), t + V3(-3.2 - f * 6, .4 + q * 4, -8 + f * 6)], [1.3, 2.1, 1.7, .2], [h[1], h[2], h[1]], 'hair', 9, 7); [s.ball(t + V3(.1, y * 1.6, .5), 1.1, red, 'cloth', 10, (.6, 1.1, 1)) for y in (-1, 1)]; s.ball(t + (0, 0, .5), .7, '#ffb0a0', 'cloth', 8) # 束ねた髪
    b.legs('#f0dcc0', '#8a5636', top=.7, cuff=m); b.torso(wh, wh); b.arms(wh, SKIN, None, r=(1.35, 1.2, 1.1), glove=1.05); b.skirt(m, 4.2, (2.3, 3.9), hem=l); b.skirt(wh, 3.7, (2.5, 4.05), front=110)
    c = b.on(b.B); c.ball((-.2, 0, 1.5), (3.3, 4.1, 2.1), m, mat='cloth', group=17, k=.6); c.ball((-.2, 0, -1.6), (5, 6, 1.9), d, mat='cloth', group=17, cut=True); c.pop(); s.ball(b.t(2.9, 0, 2.1), .75, '#ffd86a', 'gold', 10) # 肩掛け
    a = b.w(-.6, 3.6, -.4); b.c.box(a, (1.9, 1, 1.6), '#9a5f36', .5, rz=8, mat='leather', group=18); b.c.box(a + (0, .5, .9), (2, .8, .8), '#7a4526', .4, rz=8, mat='leather', group=19); s.ball(a + (0, 1.5, .5), .4, '#ffd86a', 'gold', 8); s.tube([b.t(-.6, 2.6, 2.6) * .5 + b.t(.4, -2.4, 2.8) * .5, b.t(2.2, .6, 1.2), a + (.6, .2, 1.6)], .35, '#7a4526', 'leather', 6)
    s.lathe([(.01, 0), (.62, .15), (.62, 1.1), (.28, 1.5), (.28, 2), (.01, 2)], '#7af0b8', 'glass', a + (.8, .1, 1.1), n=10); s.lathe([(.01, 0), (.55, .15), (.55, .9), (.25, 1.3), (.25, 1.7), (.01, 1.7)], '#ff9ac0', 'glass', a + (-.7, .1, 1.1), n=10)
def _d(v): v = unit(v); return math.degrees(math.atan2(v[1], v[0])), math.degrees(math.acos(np.clip(v[2], -1, 1))), 0
