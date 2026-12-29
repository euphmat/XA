"""朽葉の根窟（地下11階から15階）。暗い根の迷路と織物を示す、五拍子の曲。"""
from song import Song

A1 = '''g3:1.5 g#3:.5 g3:1 d#3:2 | f3:1 d#3 d3 c3:2 | f3:1.5 g#3:.5 c#4:1 g#3:2 | g3:5 |
        g#3:1.5 a#3:.5 c4:1 g#3:2 | g3:1 f3 d#3 g3:2 | f3:1 d3 g#3 g3:2 | f3:1 d#3 d3 b2:2 |'''
CA = 'Cm:5 | Cm:5 | Db:5 | Cm:5 | Fm:5 | Cm/Eb:5 | Dm7b5:3 G7:2 | G7:5 |'
CB = 'Ab:5 | Eb/G:5 | Fm:5 | Cm:5 | Db:5 | Ab/C:5 | Dm7b5:5 | G7:5 |'
CC = 'Cm:5 | Db/C:5 | Cm:5 | Db/C:5 | Cm:5 | Gb:5 | Fm:5 | G7:5 |'


def make():
    s = Song('area3', '朽葉の根窟', 112, meter=5, intro=10, length=200, hall=2.4, lufs=-18, dark=0.4)
    a, a2, b, c, d = 10, 50, 90, 130, 170
    P = s.prog
    pi = P('Cm:5 | Cm:5 |', 0)
    p1, p2, pb, pc, pd = P(CA, a), P(CA, a2), P(CB, b), P(CC, c), P(CA, d)
    s.melody = ('bassoon', 'clarinet', 'violin', 'horns', 'cellos')
    s.quiet = ('psaltery',)

    # 五拍子を3+2に分ける低音の反復
    lo = s.part('ostinato', [('cellos.pizz', 0, 0), ('basses.pizz', -1, -12)], mix=-4, pan=0.12, width=0.7, send=-13)
    for p, v in ((pi, 74), (p1, 76), (p2, 80), (pc, 78), (pd, 88)):
        for t, dd, ch in p.items:
            r = 36 + (ch.bass - 36) % 12
            f = r + 7 if (ch.root + 7) % 12 in ch.tones and ch.bass == ch.root else r + (ch.tones[2] - ch.bass) % 12
            for k, n, w in ((0, r, 8), (1, r, -8), (1.5, f, 0), (2.5, r + 12, 2), (3, r, 4), (4, f, -2), (4.5, r, -8)):
                if k < dd:
                    lo.add(t + k, .5, n, v + w)
    lo.bass(pb, 'c2', '1:3 5:2', 74)

    dt = s.part('plucks', [('dantranh', 0, 0)], mix=-7, pan=-0.35, send=-9)
    fig = [0, None, 2, None, 1, 3, None, 2, None, 1]
    for p, v in ((pi, 58), (p1, 60), (p2, 62), (pd, 70)):
        dt.arp(p, 'g3', 'c5', fig, .5, v, dur=1.0, accent=(0, 5))
    dt.arp(pc, 'g3', 'g5', [0, 1, 2, 3, 4, 5, 4, 3, 2, 1], .5, 66, dur=1.0, accent=(0, 6))
    ps = s.part('psaltery', 'psaltery', mix=-10, pan=0.4, send=-6)
    ps.arp(pb, 'g3', 'd#5', [4, 3, 2, 1, 0, 1, 2, 3, 2, 1], .5, 56, dur=1.4)

    bn = s.part('bassoon', ['bassoon'], mix=-1.5, pan=0.08, send=-9, legato=True, swell=3, eq=[('pk', 1200, 2, .8)])
    bn.play(A1, a, 84)
    bn.play(A1, a2, 80)
    bn.play('g3:5 | g#3:5 | g3:5 | f3:5 | d#3:5 | f#3:5 | g#3:5 | f3:3 g3:2 |', c, 58)

    cl = s.part('clarinet', ['clarinet'], mix=-3.5, pan=-0.14, send=-9, legato=True, swell=3)
    cl.play('''r:5 | r:5 | r:3 g#4:1 f4 | d#4:3 f4:1 d#4 | c4:5 | d#4:3 g4:2 | f4:3 f4:2 | d4:3 g4:2 |''', a2, 70)
    cl.play('r:5 | r:1.5 f4:.5 g#4 c#5 c5:2 | r:5 | r:1.5 f4:.5 g#4 c#5 g#4:2 | r:5 | r:5 | c5:1.5 g#4:.5 f4:1 c4:2 | b3:3 d4:2 |', c, 74)
    cl.play(A1, d, 78, up=12)

    vl = s.part('violin', ['violin'], mix=-3.5, pan=-0.2, send=-7, legato=True, swell=4)
    vl.play('''c5:1.5 d#5:.5 g#5:1 g5:2 | a#4:1.5 c5:.5 d#5:1 a#4:2 | c5:1 g#4 c5 f5:2 | d#5:3 d5:1 c5 |
               c#5:1.5 d#5:.5 f5:1 g#5:2 | g5:1 d#5 c5 d#5:2 | d5:1 f5 g#5 f5:2 | d5:3 b4:2 |''', b, 78)

    vi = s.part('violins', ['violins'], mix=-4, pan=-0.32, send=-7, legato=True, swell=3)
    vi.play('c5:5 | c5:5 | c5:5 | d#5:5 | c5:5 | c5:5 | d5:5 | d5:5 |', a2, 52)
    vi.play('r:5 | r:5 | r:5 | r:5 | f5:5 | d#5:5 | f5:5 | f5:5 |', b, 56)
    vi.play(A1, d, 90, up=24)
    tr = s.part('tremolo', ['violas.trem'], mix=-9, pan=0.25, send=-7, swell=4)
    tr.pad(pc, 'g3', 'd#4', 2, 56)

    va = s.part('strings', ['violas'], mix=-8.5, pan=0.18, send=-8, legato=True, swell=3)
    va.pad(p1, 'g3', 'd4', 2, 44)
    va.pad(p2, 'g3', 'g4', 3, 54)
    va.pad(pb, 'c3', 'd#4', 3, 56)
    va.pad(pd, 'g3', 'g4', 3, 68)

    ce = s.part('cellos', ['cellos'], mix=-5, pan=0.34, send=-9, legato=True, swell=3)
    ce.play('g#2:5 | g2:5 | f2:5 | c3:5 | c#3:5 | c3:5 | d3:5 | g2:5 |', b, 64)
    ce.play('c3:3 d3:1 d#3 | g3:3 d#3:2 | g#3:3 f3:2 | d#3:5 | c3:3 f3:2 | d#3:3 c3:2 | d3:3 b2:2 | g2:5 |', d, 78)

    ho = s.part('horns', ['horn'], mix=-7, pan=-0.28, send=-6, legato=True, swell=4, unison=2, spread=5)
    ho.play('g#3:5 | a#3:5 | g#3:3 c4:2 | g3:5 | g#3:5 | g#3:3 c4:2 | f3:5 | g3:5 |', b, 56)
    ho.play('g3:5 | g3:5 | g#3:5 | g3:5 | g#3:3 c4:2 | g3:5 | g#3:3 g3:2 | g3:5 |', d, 72)

    dr = s.part('percussion', None, mix=-6, pan=0.0, send=-11)
    dr.hit('framedrum', 'X..o..x.o.', at=0, step=.5, times=18, vel=-14)
    dr.hit('framedrum', 'X.....x...', at=b, step=.5, times=8, vel=-20)
    dr.hit('framedrum', 'X..o..x.o.', at=c, step=.5, times=8, vel=-10)
    dr.hit('framedrum', 'X..o..X.ox', at=d, step=.5, times=8, vel=-6)
    dr.hit('darbuka.dum', 'x.....o.............', at=c, step=.25, times=8, vel=-14)
    for t0, n, v in ((a2, 8, -26), (c, 8, -16), (d, 8, -16)):
        dr.hit('darbuka.tek', '..-.o.-.o...o.-.-.o.', at=t0, step=.25, times=n, vel=v)
        dr.hit('darbuka.ka', '......o.........o...', at=t0, step=.25, times=n, vel=v - 4)
    dr.hit('shaker.down', 'o.o.o.o.o.', at=a2, step=.5, times=8, vel=-20).hit('shaker.up', '.-.-.-.-.-', at=a2, step=.5, times=8, vel=-12)
    dr.hit('shaker.down', 'o.o.o.o.o.', at=d, step=.5, times=8, vel=-16).hit('shaker.up', '.-.-.-.-.-', at=d, step=.5, times=8, vel=-8)
    dr.hit('bigdrum', 'x', at=b, step=1, vel=-20).hit('gong', 'o', at=c, vel=-24).hit('cymbal.swell', 'x', at=d - 5.2, vel=-30).hit('bigdrum', 'x', at=d, vel=-10)
    return s
