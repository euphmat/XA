"""翠の回廊（地下1階から5階）。明るい樹の内部を歩む曲。"""
from song import Song

A1 = '''e5:1 a4:.5 b4 c#5:1 e5 | b4:1.5 c#5:.5 b4:1 g#4 | a4:1 c#5:.5 e5 f#5:1.5 e5:.5 | d5:1 c#5:.5 d5 a4:2 |
        e5:1 a4:.5 b4 c#5:1 a5 | f#5:1.5 e5:.5 d5:1 f#5 | b4:1 c#5:.5 d5 f#5:1 d5 | b4:3 r:1 |'''
A2 = '''e5:1 a4:.5 b4 c#5:1 e5 | b4:1.5 c#5:.5 b4:1 g#4 | a4:1 c#5:.5 e5 f#5:1.5 e5:.5 | d5:1 c#5:.5 d5 a4:2 |
        c#5:.5 d5 e5:1 a5 e5 | f#5:1.5 a5:.5 f#5:1 d5 | f#5:1 d5:.5 c#5 b4:1 g#4 | a4:3 r:1 |'''
CA = 'A:4 | E/G#:4 | F#m7:4 | D:4 | A/C#:4 | D:4 | Bm7:4 | E7sus4:2 E:2 | A:4 | E/G#:4 | F#m7:4 | D:4 | A/C#:4 | D:4 | Bm7:2 E7:2 | A:4 |'
CB = 'F#m:4 | C#m:4 | D:4 | A:4 | F#m:4 | B7/D#:4 | D:4 | E7sus4:2 E:2 |'
CC = 'Cadd9:4 | G/B:4 | D/F#:4 | A:4 | Fmaj7:4 | C/E:4 | E7sus4:4 | E7:4 |'


def make():
    s = Song('area1', '翠の回廊', 104, intro=8, length=192, hall=2.0, lufs=-18)
    a, b, a2, c = 8, 72, 104, 168
    P = s.prog
    pi = P('A:4 | A6:4 |', 0)
    p1, pb, p2, pc = P(CA, a), P(CB, b), P(CA, a2), P(CC, c)
    s.melody = ('oboe', 'flute', 'violins', 'clarinet')

    # 木の内部を歩む拍を刻む、マリンバとピチカートの伴奏
    ma = s.part('marimba', 'marimba', mix=-6.5, pan=-0.3, send=-11)
    pat = [0, 2, 1, 3, 2, 4, 3, 2]
    for p, v in ((pi, 70), (p1, 66), (p2, 70)):
        ma.arp(p, 'a3', 'e5', pat, .5, v, accent=(0, 3, 6))
    ma.arp(pc, 'g3', 'e5', [0, None, 1, 2, None, 3, None, 2], .5, 62, accent=(0, 3))

    pz = s.part('pizz', [('violas.pizz', 0, 0), ('violins.pizz', -3, 12)], mix=-8, pan=0.22, send=-11)
    for p in (p1, p2):
        rows = p.voices(55, 69, 2)
        for t, d, v in rows:
            for k in range(int(d)):
                for q in v:
                    pz.add(t + k + .5, .5, q, 66 if k % 2 else 58)
    for t, d, v in pb.voices(55, 71, 2):
        for k in range(int(d * 2)):
            pz.add(t + k * .5, .5, v[k % 2], 64 if k % 2 == 0 else 54)

    ba = s.part('bass', [('basses.pizz', 0, 0), ('cellos.pizz', -2, 12)], mix=-5, pan=0.1, width=0.7, send=-15)
    ba.bass(pi, 'e1', "1:1.5 5:.5 1:1 5:1", 76)
    ba.bass(p1, 'e1', "1:1.5 5:.5 1:1 5:1", 78)
    ba.bass(pb, 'e1', "1:1 5:1 8:1 5:1", 76)
    ba.bass(p2, 'e1', "1:1.5 5:.5 1:1 5:1", 86)
    ba.bass(pc, 'e1', "1:4", 74)

    ob = s.part('oboe', ['oboe'], mix=-1.5, pan=0.1, send=-9, legato=True, swell=2, short='flute.stac')
    ob.play(A1, a, 82)
    ob.play('r:4 | r:4 | r:4 | r:4 | r:2 a4:1 c#5 | d5:1.5 f#5:.5 d5:1 a4 | d5:1 b4:.5 a4 g#4:1 e4 | c#5:3 r:1 |', a + 32, 62)
    ob.play('c#5:1.5 d5:.5 c#5:1 a4 | g#4:3 e4:1 | f#4:1 a4 d5 e5 | c#5:3 r:1 |', b, 82)
    ob.play('r:4 | r:4 | r:4 | r:4 | a4:4 | a4:2 f#4 | f#4:2 a4 | a4:2 g#4 | a4:4 | g#4:4 | a4:4 | f#4:2 a4 | a4:4 | d5:2 a4 | a4:2 e4 | e4:3 r:1 |', a2, 62)

    fl = s.part('flute', [('flute', 0, 0)], mix=-2, pan=-0.12, send=-8, legato=True, swell=3)
    fl.play(A2, a + 32, 78, up=12)
    fl.play('r:4 | r:4 | r:4 | r:1 e6:.5 c#6 a5:1 e5 | r:4 | r:4 | r:4 | r:4 |', b, 66)
    fl.play(A1, a2, 74, up=12)
    fl.play(A2, a2 + 32, 80, up=12)
    fl.play('g5:1.5 e5:.5 d5:1 c5 | b4:1 d5 g5:2 | f#5:1.5 a5:.5 d6:2 | c#6:3 r:1 | r:4 | r:4 | r:4 | r:4 |', c, 72)

    cl = s.part('clarinet', ['clarinet'], mix=-5, pan=0.2, send=-9, legato=True, swell=2)
    cl.play('c#4:2 e4:2 | e4:4 | e4:2 c#4 | a4:4 | c#4:2 e4 | f#4:4 | d4:2 f#4 | a4:2 g#4:1 r |', a + 32, 62)
    cl.play('r:4 | r:4 | r:4 | r:4 | a5:1.5 g5:.5 e5:1 c5 | e5:1 d5:.5 c5 g4:2 | a4:1 b4 d5 e5 | g#4:3 r:1 |', c, 76)

    vi = s.part('violins', ['violins'], mix=-1, pan=-0.32, send=-8, legato=True, swell=3)
    vi.play('r:4 | r:4 | r:4 | r:4 | f#5:1.5 e5:.5 c#5:1 a4 | d#5:2 f#5:1 b4 | d5:1.5 e5:.5 f#5:1 a5 | b5:2 g#5 |', b, 84)
    vi.play(A1, a2, 88)
    vi.play(A2, a2 + 32, 94)
    vi.play('g4:4 | g4:4 | a4:4 | a4:4 | c5:4 | c5:4 | d5:4 | d5:4 |', c, 52)

    va = s.part('strings', [('violas', 0, 0)], mix=-8, pan=0.2, send=-8, legato=True, swell=2)
    va.pad(p1, 'c#3', 'e4', 2, 46)
    va.pad(pb, 'c#3', 'f#4', 3, 60)
    va.pad(p2, 'c#3', 'e4', 3, 62)
    va.pad(pc, 'c3', 'e4', 3, 54)

    ce = s.part('cellos', ['cellos'], mix=-4.5, pan=0.34, send=-9, legato=True, swell=3)
    ce.play('f#3:4 | e3:4 | d3:2 f#3 | a3:3 g#3:1 | f#3:4 | f#3:4 | f#3:2 a3 | a3:2 g#3 |', b, 66)
    ce.play('''c#4:2 e3:1 a3 | g#3:2 b3:1 g#3 | c#4:2 a3:1 c#4 | d4:3 a3:1 | a3:2 e4 | d4:2 a3:1 d4 | f#3:2 b3 | b3:3 r:1 |
               c#4:2 e3:1 a3 | g#3:2 b3:1 e4 | c#4:2 a3:1 c#4 | d4:3 a3:1 | a3:2 e4 | d4:2 a3 | d4:2 b3:1 d4 | c#4:3 r:1 |''', a2, 72)
    ce.play('c3:4 | b2:4 | f#2:4 | a2:4 | f2:4 | e2:4 | e2:4 | e2:4 |', c, 62)

    ho = s.part('horns', ['horn'], mix=-7, pan=-0.25, send=-6, legato=True, swell=3, unison=2, spread=5)
    ho.play('a3:4 | c#4:4 | a3:4 | e4:4 | c#4:4 | d#4:4 | d4:2 a3 | b3:4 |', b, 56)
    ho.play('e4:3 e4:1 | e4:4 | e4:4 | d4:2 a3 | a3:2 c#4 | d4:4 | d4:2 d4 | a3:3 r:1 |', a2 + 32, 66)

    ha = s.part('harp', 'harp', mix=-10, pan=0.4, send=-8)
    ha.play('a4:.5 e5 a5 c#6 e6:2 | r:4 |', 0, 58)
    ha.arp(pb, 'a3', 'a5', [0, 1, 2, 3, 4, 3, 2, 1], .5, 56)
    ha.arp(pc, 'c4', 'e6', [0, 1, 2, 3, 4, 5, 6, 7, 8, 7, 6, 5, 4, 3, 2, 1], .25, 52)

    gl = s.part('glock', 'glockenspiel', mix=-15, pan=-0.45, send=-6)
    gl.play('r:3 e6:.5 a6 | r:4 | r:3 c#6:.5 e6 | r:4 | r:3 a6:.5 e6 | r:4 | r:4 | r:2 e6:.5 g#6 b6:1 |', a2, 58)
    gl.play('r:3 e6:.5 a6 | r:4 | r:3 c#6:.5 e6 | r:4 | r:3 a6:.5 e6 | r:4 | r:4 | r:1 e6:.5 a6 c#7:2 |', a2 + 32, 58)

    dr = s.part('percussion', None, mix=-12, pan=0.0, send=-10)
    dr.hit('shaker.down', 'x.o.x.o.', at=0, step=.5, times=26, vel=-22).hit('shaker.up', '.o.o.o.o', at=0, step=.5, times=26, vel=-26)
    dr.hit('framedrum', 'x..o..x.', at=a, step=.5, times=16, vel=-14).hit('framedrum', 'x..o..x.', at=a2, step=.5, times=16, vel=-6)
    dr.hit('woodblock', '...o..o.', at=a2, step=.5, times=16, vel=-26)
    dr.hit('bongo.hi', '......oo', at=a + 32, step=.5, times=8, vel=-26).hit('bongo.lo', '....o...', at=a + 32, step=.5, times=8, vel=-26)
    dr.hit('triangle', 'o.......', at=b, step=1, times=4, vel=-20).hit('cymbal.swell2', 'x', at=a2 - 2, vel=-34)
    dr.hit('marktree', 'x', at=c - 1, vel=-40).hit('cymbal', 'o', at=a2, vel=-20)
    return s
