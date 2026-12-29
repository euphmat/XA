# 追加の4職業（アーチャー、サモナー、双剣士、リーパー）の髪と服
import math
import numpy as np
from kit3 import *
from hero import hero
from heroes_1 import SKIN, HAIR, CLOTH, spiky, _d

HAIR.update(ginger=('#7a3a1c', '#c8702c', '#f4a850'), lilac=('#6a4a8a', '#b492d0', '#ecd8f6'), snow=('#8a92b4', '#d2daea', '#ffffff'), black=('#17141f', '#322c42', '#665c80'), mint=('#2a6a66', '#5cb4a0', '#b4ecd0'), wine=('#3a1226', '#7a2440', '#c05068'))
CLOTH.update(leaf=('#2c4420', '#5a8436', '#a4c860'), sand=('#5c4430', '#a08058', '#dcc494'), night=('#1a2148', '#33408a', '#6c80cc'), ivory=('#a89c98', '#ece6da', '#ffffff'), wine=('#4a1024', '#8e2238', '#d0505c'), ink=('#15121e', '#2f2a40', '#5a5276'), moss=('#1c3230', '#355a52', '#6c9a80'), plum=('#341434', '#6a2c62', '#b05c9c'))
def look(hair, cloth, style=0, eye='#3a6ab0', trim=None): return dict(hair=HAIR[hair], cloth=CLOTH[cloth], style=style, eye=eye, trim=trim)

def bangs(b, h, ys=(-2.9, -1.2, .6, 2.6), low=0, side=True):
    """額に掛かる前髪と、頬に沿う毛束"""
    return [((2.5, y, 3.5), (4.8, y * 1.12, 2.2), (5.1, y * 1.28 + (.4 if k % 2 else -.3), -.1 - low), 1.02) for k, y in enumerate(ys)] + ([((1.2, y * 4.1, 1.6), (1.9, y * 4.95, -1.4), (2.2, y * 4.3, -4.6 - low), .95) for y in (-1, 1)] if side else [])
def banner(s, b, at, cols, L, w=1., spread=1., back=1.8, mat='cloth'):
    """風になびく布。首巻きや鉢巻きの端に使用する"""
    f, q = b.sw; s.tube([at, at + V3(-back - f * 1.6, spread * .5 + q, -L * .36 + f * 2), at + V3(-back * 1.2 - f * 5, spread + q * 3, -L * .72 + f * 4.4), at + V3(-back - f * 8, spread * 1.2 + q * 4.6, -L + f * 7)], [w * .9, w * 1.2, w * 1.1, w * .35], cols, mat, 7, 7)

@hero([look('ginger', 'leaf', eye='#3f8a3a', trim='#f0c050'), look('snow', 'teal', 1, '#2a8a9a', '#f4e8c8'), look('navy', 'sand', 2, '#8a5a2a', '#d84a3a')])
def archer(s, b, o):
    """アーチャー。羽根飾りの帽子、短い外套、革の胸当て、背中の矢筒"""
    d, m, l = o['cloth']; h, st, tr = o['hair'], o['style'], o['trim']; f, q = b.sw; lea, dk = '#a0683a', '#6a4028'
    b.face(SKIN, ear=st != 2); b.eyes(o['eye']); b.legs('#e8dcc0' if st != 1 else '#d8e4e4', lea, top=.95, cuff=dk); b.torso(m, m); b.arms('#f2ead6' if st != 2 else m, SKIN, lea, r=(1.4, 1.2, 1.15), glove=1.1); b.skirt(m, 3.1, (2.3, 3.5), open_=30, hem=l)
    c = b.on(b.B); c.ball((.35, .4, .5), (2.5, 2.7, 2.2), lea, mat='leather', group=16); c.ball((-1.8, 0, 2.6), (2.6, 3.7, 1.5), m if st != 2 else tr, mat='cloth', group=17, k=.5); c.pop(); c = b.on(b.W); c.ring((0, 0, .5), 2.3, .45, dk, mat='leather', group=7); c.pop(); s.ball(b.w(2.4, .4, .5), .6, tr if st != 2 else '#f0c050', 'gold', 8)
    b.cape(m if st != 2 else tr, 5.6, 2.9, 1.2, hem=l if st != 2 else '#f0a060')
    a, e = b.t(-3.1, -1.6, -2.6), b.t(-3.9, 1.6, 4.2); u = unit(e - a); s.tube([a, a + (e - a) * .5, e], [1.25, 1.4, 1.5], [lea, dk], 'leather', 10); s.ball(e, 1.55, '#f0c050', 'gold', 10, (.8, .8, .8)) # 矢筒と、矢羽根
    for k, (x, y) in enumerate(((.7, .1), (-.7, .5), (0, -.8))): p = e + b.B[:3, :3] @ V3(x * .8, y * .9, 0) + u * .6; s.tube([p, p + u * 1.6], .3, '#c8a070', 'leather', 5); s.tube([p + u * 1.1, p + u * 2.2, p + u * 3.1], [.7, .95, .3], ['#ffffff', ['#e8544a', '#ffd86a', '#7ad0c0'][k]], 'cloth', 6)
    if st == 0: # 羽根飾りの帽子
        b.hair(h, bangs(b, h) + [((-3, y, 0), (-5.2, y * 1.1, -1.4), (-5.4, y * 1.2, -4.2), 1.25) for y in (-3, -1, 1, 3)])
        c = b.on(b.H); c.ball((-1.2, 0, 3.6), (4.9, 5, 3.3), m, mat='cloth', group=12, k=.9); c.rod((-2, 0, 4.4), (-7.2 - f, q, 5.6 - f), 2.6, .5, m, mat='cloth', group=12, k=2); c.rod((-1, 0, 2.6), (6.6, 0, 3.4), 1.1, .5, l, mat='cloth', group=13, k=.5, flat=None); c.ring((-.8, 0, 2.5), 5, .75, l, ry=-6, mat='cloth', group=13); c.pop()
        p = b.h(-1, 4.9, 3.4); s.tube([p, p + V3(-1.6 - f, .8, 2.6), p + V3(-4.4 - f * 2, 1 + q, 4.6 - f), p + V3(-7.4 - f * 3, .8 + q * 2, 4 - f * 2)], [.5, 1.25, 1.1, .2], ['#c8323c', '#f0604c', '#ffb080'], 'cloth', 7, 7); s.ball(p, .8, tr, 'gold', 8)
    elif st == 1: # 長い耳、額飾り、背中へ流した長い髪
        b.hair(h, bangs(b, h, low=.4) + [((-2.6, y, 2.8), (-5.4, y * 1.1, -1.4), (-5 - abs(y) * .1, y * 1.2, -8.6), 1.55) for y in (-3, -1, 1, 3)]); c = b.on(b.H); [c.rod((-.4, y * 4.3, -.6), (-3.4, y * 8, 1.6), 1.1, .25, SKIN, mat='face', group=20, k=.3) for y in (-1, 1)]; c.pop()
        A = np.linspace(-1.9, 1.9, 13); s.tube([b.h(4.7 * math.cos(a) + .4, 4.9 * math.sin(a), 2.3) for a in A], .45, tr, 'gold', 7, 3); s.gem(b.h(5.2, 0, 2.2), .8, 1.7, '#5fe0c8')
    else: # 目深に被った頭巾
        b.hair(h, bangs(b, h, low=.3), shell=False); c = b.on(b.H); c.ball((-.7, 0, .8), (5.6, 5.7, 5.5), m, mat='cloth', group=12, k=1.); c.rod((-3, 0, 3.8), (-7 - f, q, 3 - f), 3, .6, m, mat='cloth', group=12, k=2.2); c.rod((-1.8, 0, -3), (-1, 0, -5.6), 4.6, 3.8, m, mat='cloth', group=12, k=1.6); c.ball((4.4, 0, -1.2), (4.4, 4.2, 4.9), d, mat='cloth', group=12, cut=True, k=.8); c.pop(); A = np.linspace(-2.3, 2.3, 15); s.tube([b.h(3 - .5 * abs(math.sin(a)), 4.6 * math.sin(a), -.8 + 5.3 * math.cos(a)) for a in A], .45, l, 'cloth', 7, 3); banner(s, b, b.t(-1.4, 1.6, 2.6), [tr, '#f08058'], 7.4)

@hero([look('lilac', 'night', eye='#8a4ac0', trim='#ffd86a'), look('black', 'ivory', 1, '#c0503a', '#d83e42'), look('mint', 'plum', 2, '#2a9a8a', '#f4c8e0')])
def summoner(s, b, o):
    """サモナー。月の髪飾り、星を散らした広い袖の衣、宝玉の首飾り"""
    d, m, l = o['cloth']; h, st, tr = o['hair'], o['style'], o['trim']; f, q = b.sw; gold = '#ffd86a'; wh = '#f8f2e6' if st != 1 else '#d83e42'
    b.face(SKIN, ear=False); b.eyes(o['eye']); b.legs(wh if st != 1 else '#f0e8dc', '#5a3a6a' if st != 1 else '#8a2a32', top=.55); b.torso(m); b.skirt(wh, 5.6, (2.2, 4.2), hem=gold, sway=.8); b.skirt(m, 5.3, (2.35, 4.6), open_=76, hem=tr, sway=.8)
    b.arms(m, SKIN, None, r=(1.3, 1.5, 1.7), glove=1.05)
    for k in 'RL': # 広がる袖
        v = b.ha[k] - b.el[k]; w = unit(v); p = b.ha[k] - w * .8; r = _d(v); b.c.rod(b.el[k], p, 1.5, 2.1, m, mat='cloth', group=20 + (k == 'L'), k=.4); b.c.ring(p, 2, .42, tr, *r, mat='gold' if st != 2 else 'cloth', group=22 + (k == 'L')); s.tube([p, p + V3(-1 - f * 1.4, q * .6, -2.4 + f), p + V3(-1.6 - f * 3, q, -4.2 + f * 2)], [1.7, 1.4, .3], [m, l], 'cloth', 7)
    c = b.on(b.B); c.ring((0, 0, 2), 2.7, .9, wh, mat='cloth', group=17); c.pop(); s.gem(b.t(2.9, .3, .9), .95, 2.1, '#6fe8ff' if st == 0 else '#ff7a6a' if st == 1 else '#b48aff'); c = b.on(b.W); c.ring((0, 0, .7), 2.3, .6, tr if st != 2 else gold, mat='gold' if st != 1 else 'cloth', group=7); c.pop(); s.ball(b.w(2.2, 1.6, .5), .75, gold, 'gold', 8)
    for y in (-1, 1): e = b.w(-.6, y * 2.6, .4); s.tube([e, e + V3(-1 - f * 2, y * .8 + q, -2.8 + f), e + V3(-1.2 - f * 5, y * 1.2 + q * 2, -5.4 + f * 4)], [.9, 1.05, .5], [tr, l if st != 1 else '#f0705c'], 'cloth', 7) # 帯の端
    if st == 0: # 左右で結んだ長い髪と、三日月の飾り
        b.hair(h, bangs(b, h, low=.2))
        for y in (-1, 1): t = b.h(-1.4, y * 4.5, 2.6); s.ball(t, 1.15, gold, 'gold', 9); s.tube([t, t + V3(-1.4 - f, y * 2.2 + q, -.6 + f), t + V3(-2.4 - f * 3.4, y * 3 + q * 2, -5.6 + f * 3), t + V3(-1.6 - f * 5.6, y * 2.2 + q * 4, -10.6 + f * 6)], [1.2, 1.9, 1.6, .2], [h[1], h[2], h[1]], 'hair', 9, 7)
        A = np.linspace(.25, 4.95, 15); s.tube([b.h(4.6, 1.9 * math.cos(a - .5) + .1, 5.7 + 1.9 * math.sin(a - .5)) for a in A], [.12 + .72 * math.sin(math.pi * i / 14) for i in range(15)], [gold, '#fff0b0'], 'gold', 8, 3); s.gem(b.h(4.9, .3, 3.2), .7, 1.5, '#6fe8ff')
    elif st == 1: # 二本の角の飾りと、切り揃えた黒髪
        b.hair(h, [((2.4, y, 3.6), (4.9, y * 1.1, 2.4), (5.2, y * 1.15, .1), 1.15) for y in (-3.2, -1.7, -.2, 1.4, 3)] + [((.8 - a * 3.4, y * (4.4 - a * 1.6), 1), (.4 - a * 4.4, y * (5.2 - a * 1.6), -3), (.6 - a * 4.4, y * (4.8 - a * 1.6), -7.4), 1.5) for y in (-1, 1) for a in (0, .5, 1)]); c = b.on(b.H); c.ring((-.2, 0, 2.7), 5.1, .55, '#d83e42', ry=-4, mat='cloth', group=13); c.pop()
        for y in (-1, 1): s.tube([b.h(1.4, y * 3.4, 4), b.h(2, y * 5, 6.2), b.h(1.2, y * 5.2, 9.2)], [1.15, .9, .2], [gold, '#fff4c0'], 'gold', 8)
        s.gem(b.h(5, 0, 2.7), .8, 1.7, '#ff7a6a')
    else: # 花の冠と、背中へ流れる波打つ髪
        b.hair(h, bangs(b, h) + [((-2.4, y, 3), (-5.6, y * 1.3, -.6), (-4.6 - abs(y) * .2, y * 1.1, -4.4), 1.7) for y in (-3, -1, 1, 3)] + [((-4.4, y, -3.6), (-6, y * 1.3, -6), (-4.6, y * 1.4, -9.4), 1.45) for y in (-2.6, -.6, 1.4, 3)])
        A = np.linspace(-2.5, 2.5, 13); s.tube([b.h(4.6 * math.cos(a) - .1, 4.9 * math.sin(a), 3.5) for a in A], .6, '#5a9a4a', 'cloth', 6, 3)
        for i, a in enumerate(np.linspace(-1.9, 2.3, 8)): s.ball(b.h(4.9 * math.cos(a) - .1, 5.2 * math.sin(a), 3.7), 1.15, ['#fff4fa', '#ff9ac8', '#ffe08a'][i % 3], 'cloth', 8)

@hero([look('snow', 'ink', eye='#c83a4a', trim='#d83244'), look('wine', 'jade', 1, '#d08a2a', '#ffd070'), look('black', 'ochre', 2, '#3a8ac0', '#4a8ae0')])
def dual(s, b, o):
    """双剣士。鉢巻き、なびく首巻き、軽い革の装束、両腕の手甲"""
    d, m, l = o['cloth']; h, st, tr = o['hair'], o['style'], o['trim']; f, q = b.sw; gold, dk = '#e8b84a', '#4a3040'; t2 = mix(tr, '#ffffff', .22)
    b.face(SKIN); b.eyes(o['eye']); b.legs(d if st == 0 else '#5a4238', m if st == 0 else '#8a5636', top=.8, cuff=gold); b.torso(m, d, (2.35, 2.75, 2.4)); b.arms(SKIN, SKIN, dk if st != 2 else '#7a4a30', r=(1.25, 1.15, 1.25), mat='face', glove=1.1)
    for k in 'RL': p = b.el[k] + (b.ha[k] - b.el[k]) * .42; b.c.rod(b.el[k] + (b.ha[k] - b.el[k]) * .2, b.ha[k] - (b.ha[k] - b.el[k]) * .12, 1.35, 1.45, dk if st != 2 else '#7a4a30', mat='leather', group=20 + (k == 'L'), k=.2); b.c.ring(p, 1.4, .38, gold, *_d(b.ha[k] - b.el[k]), mat='gold', group=22 + (k == 'L'))
    b.skirt(m, 3.6, (2.2, 3.5), open_=96, hem=gold); c = b.on(b.W); c.ring((0, 0, .5), 2.25, .6, tr, mat='cloth', group=7); c.pop(); c = b.on(b.B); c.ring((.1, 0, 2.5), 2.1, 1.05, tr, ry=-6, mat='cloth', group=11); c.rod((1.9, -1.9, 1.6), (2.2, 1.6, -1.4), .5, .5, gold, mat='leather', group=16, k=.1); c.pop()
    banner(s, b, b.t(-1.8, 1.5, 2.6), [tr, t2], 9.4, 1.05, 1.4, 2.2); banner(s, b, b.t(-1.8, -.6, 2.6), [t2, tr], 8, .95, -.6, 2.6); e = b.w(-.4, 2.4, .3); s.tube([e, e + V3(-.8 - f * 2, .7 + q, -2.4 + f), e + V3(-1 - f * 4, 1 + q * 2, -4.4 + f * 3)], [.8, .9, .4], [tr, t2], 'cloth', 7)
    if st == 0: spiky(b, h, 0)
    elif st == 1: # 高い位置で束ねた髪
        b.hair(h, bangs(b, h)); t = b.h(-3.4, .2, 4.4); s.ball(t, 1.2, gold, 'gold', 9); s.tube([t, t + V3(-2 - f * 1.4, .4 + q, 2 + f), t + V3(-5.2 - f * 3, .6 + q * 2, -.6 + f * 3), t + V3(-5.6 - f * 5, .4 + q * 4, -6.8 + f * 6)], [1.3, 2, 1.9, .2], [h[1], h[2], h[1]], 'hair', 9, 7)
    else: # 短く跳ねた髪と、口元の覆い
        b.hair(h, bangs(b, h, side=False) + [((-1 - k, y, 4), (-3 - k, y * 1.3, 5.4 - k), (-5.4 - k, y * 1.7, 4.6 - k * 2.4), 1.15) for y in (-2.4, 0, 2.4) for k in (0, 1.4)] + [((-3.4, y, 0), (-5.4, y * 1.1, -1), (-6, y * 1.2, -3), 1.1) for y in (-2.8, -.9, 1, 2.9)]); c = b.on(b.H); c.ball((.7, 0, -3), (4.5, 4.7, 2.1), tr, mat='cloth', group=14, k=.3); c.pop()
    if st != 2: c = b.on(b.H); c.ring((-.3, 0, 2.2), 5.15, .62, tr, ry=-5, mat='cloth', group=13); c.pop(); [banner(s, b, b.h(-5, y, 2.6), [tr, t2], 6.2, .8, y * 1.2, 2) for y in (-.8, .9)]

@hero([look('snow', 'ink', eye='#e02c3c', trim='#8e2238'), look('black', 'wine', 1, '#c07ae0', '#e8dcc8'), look('pale', 'moss', 2, '#e0b02a', '#7ad8b0')])
def reaper(s, b, o):
    """リーパー。裾の裂けた黒い外套、骨の飾り、深い頭巾"""
    d, m, l = o['cloth']; h, st, tr = o['hair'], o['style'], o['trim']; f, q = b.sw; bone, sk = '#ece2cc', '#f4dcd0'; k0 = '#241f30' if st != 2 else '#1c3230'
    b.face(sk, ear=st == 1); b.eyes(o['eye']); b.legs(k0, '#3a3046', top=.8, cuff='#8a8098'); b.torso(k0, k0); b.arms(k0, '#3a3046', None, r=(1.35, 1.2, 1.2), glove=1.15); b.skirt(k0, 5.4, (2.2, 3.9), open_=50, hem=tr, sway=1.)
    inner = tr if st != 1 else '#c8323c'; b.cape(m, 11.4, 3.5, 1.5, hem=inner, inner=inner)
    for i, y in enumerate((-3.6, -1.6, .6, 2.8)): e = b.t(-1.6, y, 1.4); L = 9 + (i * 7) % 4; s.tube([e, e + V3(-1.6 - f * 2.4, y * .12 + q, -L * .45 + f * 2.4), e + V3(-1.9 - f * 7, y * .2 + q * 3, max(-L + f * 6.6, -b.t(0, 0, 0)[2] - 1.2))], [1.3, 1.5, .15], [m, l if i % 2 else m, inner], 'cloth', 7) # 裂けた裾
    c = b.on(b.B); c.ball((-.2, 0, 2.2), (3.2, 4.2, 1.6), m, mat='cloth', group=17, k=.5); [c.ball((.2, y * 3.7, 2.3), (1.9, 1.5, 1.3), bone, mat='bone', group=18 + (y > 0), k=.2) for y in (-1, 1)]; c.pop() # 肩の骨飾り
    for i in range(3): c = b.on(b.B); c.ring((.5, 0, .9 - i * 1.15), 2.25 - i * .1, .3, bone, mat='bone', group=24 + i); c.pop() # 肋骨の意匠
    c = b.on(b.W); c.ring((0, 0, .4), 2.3, .5, '#8a8098', mat='steel', group=7); c.pop(); s.ball(b.w(2.4, .3, .3), .8, bone, 'bone', 9)
    def skull(p, r): s.ball(p, r, bone, 'bone', 12); s.ball(p + (b.H[:3, :3] @ V3(.5, 0, -.8)) * r, r * .62, bone, 'bone', 10); [s.ball(p + (b.H[:3, :3] @ V3(.72, e * .42, -.05)) * r, r * .32, '#1a1020', 'dark', 8) for e in (-1, 1)]
    if st == 1: # 頭巾のない長い黒髪と、側頭部の髑髏の面
        b.hair(h, bangs(b, h, low=.6) + [((-2.6, y, 2.8), (-5.4, y * 1.15, -1.4), (-4.8 - abs(y) * .1, y * 1.3, -9.6), 1.6) for y in (-3, -1, 1, 3)]); c = b.on(b.H); c.ball((.2, 4.4, 2.6), (2.4, 1.3, 2.7), bone, rz=0, mat='bone', group=14, k=.3); [c.ball((x, 5.7, 2.5), (.75, .7, .85), '#1a1020', mat='dark', group=15) for x in (-.8, 1.2)]; c.ball((.2, 5.3, .2), (1.5, .7, .9), bone, mat='bone', group=14, k=.4); c.pop(); return
    b.hair(h, bangs(b, h, low=.3 if st == 0 else .1), shell=False); c = b.on(b.H); c.ball((-.8, 0, .9), (5.8, 5.9, 5.7), m, mat='cloth', group=12, k=1.2); c.rod((-3, 0, 4.4), (-8.4 - f * 1.6, q, 3.2 - f), 3.1, .4, m, mat='cloth', group=12, k=2.4); c.rod((-2, 0, -3), (-1.4, 0, -6), 4.7, 4.2, m, mat='cloth', group=12, k=1.8); c.ball((4.4, 0, -1.2), (4.5, 4.2, 5), d, mat='cloth', group=12, cut=True, k=.8); c.pop()
    A = np.linspace(-2.4, 2.4, 17); s.tube([b.h(3 - .5 * abs(math.sin(a)), 4.7 * math.sin(a), -.8 + 5.4 * math.cos(a)) for a in A], .5, tr if st == 0 else l, 'cloth', 7, 3)
    if st == 0: skull(b.h(3.2, 0, 5.2), 1.45)
    else: [s.tube([b.h(-.4, y * 4, 4.2), b.h(-2.6, y * 6.4, 6), b.h(-4, y * 7.2, 3.4), b.h(-2, y * 7.4, .8), b.h(1.2, y * 7.2, 1.4)], [1.35, 1.35, 1.2, .9, .15], [bone, '#fff8e8'], 'bone', 8) for y in (-1, 1)] # 後ろへ巻く羊の角
