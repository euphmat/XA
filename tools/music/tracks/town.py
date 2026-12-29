"""根方の町（町と施設）。黄昏の町を示す、ゆるやかな三拍子の曲。"""
from song import Song

A = '''a4:1.5 a#4:.5 c5:1 | d5:1 c5 g4 | a4:1.5 g4:.5 f4:1 | e4:2 c4:1 | d4:1 f4 a#4 | a4:1.5 g4:.5 f4:1 | g4:1 a4 a#4 | g4:3 |
       a4:1.5 a#4:.5 c5:1 | d5:1 c5 e5 | f5:1.5 e5:.5 d5:1 | c5:2 a4:1 | a#4:1 a4 g4 | c5:1.5 a#4:.5 e4:1 | f4:3 | _:2 r:1 |'''
B1 = 'd5:2 e5:1 | e5:1 d5 c5 | d5:2 c5:.5 a#4 | a4:3 | a#4:1 d5 g5 | f5:1.5 e5:.5 d5:1 | e5:1 d5 a#4 | a4:1 c#5 e5 |'
B2 = 'f5:2 e5:1 | e5:1 d5 c5 | d5:1 a#4 f5 | c5:3 | a#4:1 c5 d5 | f5:2 c5:1 | g4:1 a4 a#4 | c5:2 r:1 |'
CA = 'F:3 | C/E:3 | Dm7:3 | Am7:3 | Bb:3 | F/A:3 | Gm7:3 | C7:3 | F:3 | C/E:3 | Dm7:3 | D7/F#:3 | Gm7:3 | C7:3 | F:3 | F:3 |'
CB = 'Dm:3 | Am/C:3 | Bb:3 | F/A:3 | Gm:3 | Dm/F:3 | Em7b5:3 | A7:3 | Dm:3 | C:3 | Bb:3 | F/A:3 | Gm7:3 | C7sus4:3 | C7:3 | C7:3 |'
CC = 'Bbmaj7:3 | Am7:3 | Gm7:3 | Fmaj7:3 | Bbmaj7:3 | Am7:3 | D7sus4:3 | D7:3 | Gm7:3 | Bbm6:3 | F/A:3 | Dm7:3 | Gm7:3 | Bb:3 | C7sus4:3 | C7:3 |'


def make():
    s = Song('town', '根方の町', 98, meter=3, intro=12, length=192, hall=1.9, lufs=-18.5)
    s.tempo((0, 92), (12, 97), (100, 97), (108, 98), (154, 98), (156, 95), (198, 93), (204, 97))
    a, b, a2, c = 12, 60, 108, 156
    P = s.prog
    pi = P('F:3 | Bb/F:3 | F:3 | C7sus4:3 |', 0)
    p1, pb, p2, pc = P(CA, a), P(CB, b), P(CA, a2), P(CC, c)
    s.melody = ('recorder', 'clarinet', 'violins', 'flute')

    gt = s.part('guitar', 'nylon', mix=-3.5, pan=-0.22, send=-13, human=0.008, eq=[('hp', 70), ('pk', 180, -2, 1), ('hs', 5000, 2)])
    for p, v in ((pi, 66), (p1, 70), (pb, 70), (p2, 72), (pc, 74)):
        for t, d, ch in p.items:
            lo = 40 + (ch.bass - 40) % 12
            gt.add(t, 2.6, lo, v + 8)
            up = [q for q in range(max(52, lo + 5), 72) if q % 12 in ch.tones]
            pat = [0, 1, 2, 3, 2, 1] if int(t / 3) % 2 == 0 else [0, 2, 1, 3, 2, 1]
            for i, k in enumerate(pat):
                if i:
                    gt.add(t + i * 0.5, 1.4, up[min(k, len(up) - 1)], v - 10 + (4 if i in (2, 4) else 0))

    ha = s.part('harp', 'harp', mix=-9, pan=0.35, send=-9)
    ha.play('f5:.5 a5 c6 f6:1.5 | r:3 | c5:.5 f5 a5 c6:1.5 | r:3 |', 0, 56)
    ha.arp(p1, 'c4', 'f5', [None, 1, None, 3, None, 2], .5, 48)
    ha.arp(pb, 'd3', 'a5', [0, 2, 3, 4, 5, 4], .5, 60)
    ha.arp(p2, 'c4', 'a5', [None, 1, 2, 3, 4, 3], .5, 54)
    ha.arp(pc, 'a3', 'a5', [0, 1, 2, 3, 4, 5], .5, 58)

    rc = s.part('recorder', ['recorder'], mix=-2.5, pan=0.1, send=-9, legato=True, swell=2, eq=[('hs', 6000, -1)])
    rc.play(A, a, 78, up=12)
    rc.play('r:3 | r:3 | r:3 | r:1 c6:.5 a5 f5 g5 | a5:3 | r:3 | r:3 | r:3 | r:3 | r:3 | r:3 | r:1 a5:.5 c6 f6:1 | d6:3 | r:3 | r:3 | r:3 |', b, 60)

    cl = s.part('clarinet', ['clarinet'], mix=-2.5, pan=-0.12, send=-9, legato=True, swell=3)
    cl.play(B1, b, 80)
    cl.play('''f4:1.5 g4:.5 a4:1 | g4:1 e4 e4 | f4:1.5 e4:.5 d4:1 | c4:2 a3:1 | a#3:1 d4 f4 | f4:1.5 e4:.5 d4:1 | a#3:1 d4 g4 | e4:3 |
               f4:1.5 g4:.5 a4:1 | g4:1 g4 g4 | a4:1.5 a4:.5 f4:1 | f#4:2 d4:1 | g4:1 f4 d4 | e4:1.5 g4:.5 c4:1 | a3:3 | _:2 r:1 |''', a2, 64)
    cl.play('r:3 | r:3 | r:3 | r:3 | r:3 | r:3 | r:3 | r:3 | d5:1.5 c5:.5 a#4:1 | a#4:1.5 g4:.5 c#5:1 | c5:3 | a4:2 f4:1 | r:3 | r:3 | r:3 | r:3 |', c, 72)

    fl = s.part('flute', ['flute'], mix=-3, pan=0.16, send=-8, legato=True, swell=3)
    fl.play(B2, b + 24, 78, up=12)
    fl.play(A, a2, 66, up=12)
    fl.play('d5:1.5 f5:.5 a5:1 | g5:2 e5:1 | f5:1.5 d5:.5 a#4:1 | c5:2 r:1 | d5:1.5 f5:.5 a5:1 | c6:2 a5:1 | g5:3 | f#5:2 r:1 | r:3 | r:3 | r:3 | r:3 | a#5:1.5 a5:.5 g5:1 | f5:2 d5:1 | f5:3 | e5:2 r:1 |', c, 74)

    vi = s.part('violins', ['violins'], mix=-2.5, pan=-0.3, send=-8, legato=True, swell=3)
    vi.play('r:3 | r:3 | r:3 | r:3 | d5:2 c5:1 | a4:3 | a#4:2 g4:1 | e4:3 | r:3 | r:3 | r:3 | r:3 | a#4:3 | a#4:3 | a4:3 | _:2 r:1 |', a, 50)
    vi.play('r:3 | r:3 | r:3 | r:3 | d4:2 g4:1 | a4:2 f4:1 | g4:3 | g4:3 | a4:3 | g4:3 | f4:3 | a4:3 | g4:2 f4:1 | g4:3 | e4:3 | g4:3 |', b, 58)
    vi.play(A, a2, 84)
    vi.play('r:3 | r:3 | r:3 | r:3 | r:3 | r:3 | r:3 | r:3 | f5:3 | g5:3 | a5:2 g5:1 | f5:3 | d5:3 | d5:3 | c5:3 | a#4:3 |', c, 54)

    st = s.part('strings', ['violas'], mix=-8.5, pan=0.18, send=-8, legato=True, swell=2)
    st.pad(p1, 'c3', 'e4', 2, 48)
    st.pad(pb, 'd3', 'f4', 2, 58)
    st.pad(p2, 'c3', 'f4', 3, 62)
    st.pad(pc, 'd3', 'f4', 2, 50)

    ce = s.part('cellos', ['cellos'], mix=-6, pan=0.3, send=-10, legato=True, swell=3)
    ce.play('d3:3 | c3:3 | a#2:3 | a2:3 | g2:3 | f2:3 | e2:3 | a2:3 | d3:3 | c3:3 | a#2:3 | a2:3 | g2:3 | g2:3 | c3:3 | c3:3 |', b, 66)
    ce.play('f3:3 | e3:3 | f3:2 a3:1 | c4:2 a3:1 | a#3:2 d4:1 | c4:3 | a#3:2 g3:1 | c4:2 a#3:1 | a3:3 | g3:3 | a3:2 f3:1 | c4:3 | d4:2 a#3:1 | g3:2 a#3:1 | c4:2 a3:1 | f3:2 r:1 |', a2, 70)
    ce.play('a#2:3 | a2:3 | g2:3 | f2:3 | a#2:3 | a2:3 | d3:3 | d3:3 | g2:3 | c#3:3 | a2:3 | d3:3 | g2:3 | a#2:3 | c3:3 | c3:3 |', c, 58)

    pz = s.part('pizz', [('basses.pizz', 0, 0), ('cellos.pizz', -3, 12)], mix=-7, pan=0.25, send=-13)
    pz.bass(p1, 'e1', '1:3', 70)
    pz.bass(pb, 'e1', '1:3', 76)
    pz.bass(p2, 'e1', "1:2 5:1", 80)

    gl = s.part('glock', 'glockenspiel', mix=-15, pan=-0.4, send=-6)
    gl.play('r:3 | r:3 | r:3 | r:1 f6:.5 g6 a6:1 | r:3 | r:3 | r:3 | r:1 c6:.5 d6 e6:1 | r:3 | r:3 | r:3 | r:1 f6:.5 a6 c7:1 | r:3 | r:3 | r:.5 c6 f6 a6 c7:1 | r:3 |', a2, 58)
    gl.play('a6:1.5 f6:.5 d6:1 | r:3 | r:3 | e6:1.5 c6:.5 a5:1 | r:3 | r:3 | g6:1 d6 a6 | r:3 | r:3 | r:3 | c7:1.5 a6:.5 f6:1 | r:3 | r:3 | r:3 | r:3 | r:3 |', c, 54)

    dr = s.part('percussion', None, mix=-13, pan=0.05, send=-9)
    dr.hit('framedrum', 'x..o.-', at=a, step=.5, times=16, vel=-22).hit('framedrum', 'x..o.-', at=b, step=.5, times=16, vel=-18)
    dr.hit('framedrum', 'x..o.o', at=a2, step=.5, times=16, vel=-10).hit('tambourine', '..o..o', at=a2, step=.5, times=16, vel=-34)
    dr.hit('triangle', 'o.....', at=b, step=1, times=8, vel=-24).hit('triangle', 'o.....', at=c, step=1, times=8, vel=-24)
    dr.hit('marktree', 'x', at=c - 1, vel=-40).hit('cymbal.swell2', 'x', at=a2 - 1.2, vel=-46)
    return s
