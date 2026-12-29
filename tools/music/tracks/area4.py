"""月影の祭殿（地下16階から20階）。月光の差す祭殿を示す、独奏ヴァイオリンの三拍子の曲。"""
from song import Prog, Song

A1 = '''c#5:2 a4:1 | g#4:1.5 a4:.5 b4:1 | a4:2 f#4:1 | f#4:1 a4 d5 | f#5:1.5 e5:.5 d5:1 | c#5:2 a4:1 | b4:1 d5 g5 | f5:2 c#5:1 |
        a5:2 f#5:1 | g#5:1.5 f#5:.5 e5:1 | f#5:2 d5:1 | e5:1 c#5 a4 | d5:1 c#5 b4 | d5:1 b4 g#4 | g#4:2 f#4:1 | f4:2 r:1 |'''
B1 = '''f#5:1.5 e5:.5 d5:1 | e5:1.5 d5:.5 b4:1 | c#5:1 e5 g#5 | a5:2 f#5:1 | f#5:1 d5 b4 | e5:1 b4 g#4 | c#5:3 | b4:1 g#4 f4 |
        f#5:1.5 g#5:.5 a5:1 | g#5:1.5 f#5:.5 e5:1 | c#5:1 e5 g#5 | f#5:2 c#5:1 | d5:1 f#5 a5 | g5:2 d5:1 | c#5:1.5 d5:.5 b4:1 | g#4:2 r:1 |'''
CA = '''F#m:3 | C#7/F:3 | F#m/E:3 | D:3 | Bm:3 | F#m/C#:3 | G:3 | C#7:3 | F#m:3 | E:3 | D:3 | A/C#:3 | Bm7:3 | G#m7b5:3 | C#7sus4:3 | C#7:3 |'''
CB = 'D:3 | E/D:3 | C#m7:3 | F#m:3 | Bm7:3 | E7:3 | Amaj7:3 | C#7/F:3 | D:3 | E/D:3 | C#m7:3 | F#m:3 | D:3 | G:3 | C#7sus4:3 | C#7:3 |'
CC = 'F#m:3 | Dmaj7/F#:3 | F#m6:3 | Dmaj7/F#:3 | Bm/F#:3 | G/F#:3 | C#7sus4:3 | C#7:3 |'


def make():
    s = Song('area4', '月影の祭殿', 80, meter=3, intro=12, length=168, hall=3.4, lufs=-18.5)
    s.tempo((0, 76), (12, 80), (56, 80), (59.5, 74), (60, 82), (104, 82), (107.5, 74), (108, 80), (153, 80), (155.5, 74), (156, 76), (176, 74), (180, 80))
    a, b, a2, c = 12, 60, 108, 156
    P = s.prog
    pi = P('F#m:3 | Dmaj7/F#:3 | F#m6:3 | C#7:3 |', 0)
    p1, pb, p2, pc = P(CA, a), P(CB, b), P(CA, a2), P(CC, c)
    q = 'F#m:3 | D/F#:3 | F#m6:3 | D/F#:3 | Bm/F#:3 | G/F#:3 | C#7sus4:3 | C#7:3 |'
    qi, qc = Prog('F#m:3 | D/F#:3 | F#m6:3 | C#7:3 |', 3, 0), Prog(q, 3, c)
    s.melody = ('violin', 'flute', 'violins')

    hc = s.part('harp', 'harp', mix=-5.5, pan=0.25, send=-8)
    for p, v in ((pi, 60), (p1, 60), (p2, 66), (pc, 58)):
        hc.arp(p, 'f#3', 'c#6', [0, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2], .25, v, accent=(0,), dur=.8)
    hc.arp(pb, 'c#3', 'a5', [0, 2, 3, 4, 5, 6], .5, 64, accent=(0,))

    gl = s.part('celesta', [('glockenspiel', -4, 12), ('chimes', 0, 0)], mix=-10, pan=-0.3, send=-5)
    gl.play('c#6:.5 a5 f#5 r:1.5 | r:1.5 d6:.5 c#6 a5 | d#6:.5 c#6 a5 r:1.5 | r:1.5 f5:.5 g#5 b5 |', 0, 58)
    gl.play('''r:1.5 c#6:.5 f#6 a6 | r:3 | r:1.5 a5:.5 c#6 f#6 | r:3 | r:1.5 f#5:.5 b5 d6 | r:3 | r:1.5 g5:.5 b5 d6 | f6:1 c#6 b5 |
               r:1.5 c#6:.5 f#6 a6 | r:3 | r:1.5 a5:.5 d6 f#6 | r:3 | r:1.5 a5:.5 b5 d6 | r:3 | c#6:1 b5 g#5 | f5:3 |''', a2, 56)
    gl.play('c#6:.5 a5 f#5 c#6 a5 f#5 | c#6:.5 a5 f#5 d6 a5 f#5 | d#6:.5 a5 f#5 d#6 a5 f#5 | c#6:.5 a5 f#5 d6 a5 f#5 | d6:.5 b5 f#5 d6 b5 f#5 | d6:.5 b5 g5 d6 b5 g5 | c#6:.5 g#5 f#5 c#6 g#5 f#5 | b5:.5 g#5 f5 c#6 g#5 f5 |', c, 58)

    vl = s.part('violin', ['violin'], mix=-0.5, pan=-0.1, send=-6, legato=True, swell=4)
    vl.play(A1, a, 80)
    vl.play('r:3 | r:3 | r:3 | r:1 c#6 a5 | r:3 | r:3 | r:1 g#5 e5 | r:3 | r:3 | r:3 | r:3 | r:1 a5 c#6 | r:3 | r:3 | r:3 | r:3 |', b, 66)
    vl.play('r:3 | r:3 | r:3 | r:3 | f#5:3 | g5:3 | f#5:3 | f5:3 |', c, 66)

    fl = s.part('flute', ['flute'], mix=-2, pan=0.15, send=-6, legato=True, swell=4)
    fl.play(B1, b, 76)
    fl.play(A1, a2, 70, up=12)

    vi = s.part('violins', ['violins'], mix=-1.5, pan=-0.34, send=-6, legato=True, swell=3)
    vi.play('r:3 | r:3 | r:3 | r:3 | r:3 | r:3 | r:3 | r:3 | c#5:3 | b4:3 | a4:3 | a4:3 | f#4:3 | f#4:3 | f#4:3 | f4:3 |', a, 50)
    vi.play('a4:3 | g#4:3 | g#4:3 | a4:3 | a4:3 | g#4:3 | g#4:3 | g#4:3 | d5:3 | e5:3 | e5:3 | c#5:3 | d5:3 | d5:3 | c#5:3 | b4:3 |', b, 58)
    vi.play(A1, a2, 88)

    va = s.part('strings', ['violas'], mix=-7, pan=0.18, send=-6, legato=True, swell=3)
    va.pad(p1, 'c#3', 'c#4', 2, 48)
    va.pad(pb, 'd3', 'e4', 3, 58)
    va.pad(p2, 'c#3', 'e4', 3, 66)
    va.pad(qc, 'c#3', 'd4', 2, 50)

    ce = s.part('cellos', ['cellos'], mix=-4.5, pan=0.34, send=-8, legato=True, swell=3)
    ce.play('f#2:3 | f2:3 | e2:3 | d2:3 | b2:3 | c#3:3 | g2:3 | c#3:3 | f#2:3 | e2:3 | d3:3 | c#3:3 | b2:3 | g#2:3 | c#3:3 | c#3:3 |', a, 56)
    ce.play('d3:3 | d3:3 | c#3:3 | f#3:2 e3:1 | b2:3 | e3:3 | a2:3 | f2:3 | d3:3 | d3:3 | c#3:3 | f#3:2 e3:1 | d3:3 | g2:3 | c#3:3 | c#3:3 |', b, 64)
    ce.play('a3:2 c#4:1 | b3:2 g#3:1 | c#4:2 a3:1 | a3:2 f#3:1 | b3:2 d4:1 | a3:2 c#4:1 | d4:2 b3:1 | g#3:2 b3:1 | c#4:2 a3:1 | b3:2 g#3:1 | a3:2 d4:1 | c#4:2 a3:1 | f#3:2 b3:1 | b3:2 d4:1 | c#4:2 g#3:1 | g#3:3 |', a2, 78)

    ba = s.part('basses', ['basses'], mix=-7, pan=0.42, width=0.6, send=-12, legato=True)
    ba.bass(pb, 'e1', '1:3', 58)
    ba.bass(p2, 'e1', '1:3', 72)
    ba.bass(pc, 'e1', '1:3', 54)

    og = s.part('organ', ['renorgan'], mix=-11, pan=0.0, send=-4)
    og.pad(qi, 'f#3', 'd4', 3, 60)
    og.pad(qc, 'f#3', 'd4', 3, 60)
    og.pad(p2, 'f#3', 'e4', 3, 54)

    be = s.part('bells', 'bells', mix=-12, pan=-0.15, send=-3)
    for t, n, v in ((0, 'f#4', 60), (a2, 'f#4', 74), (a2 + 24, 'f#4', 66), (c, 'f#4', 60), (c + 12, 'b4', 54), (b, 'd4', 50)):
        be.add(t, 3, n, v)

    pc_ = s.part('percussion', None, mix=-14, send=-5)
    pc_.hit('cymbal.swell', 'x', at=a2 - 4.5, vel=-34).hit('triangle', 'o.....', at=0, step=1, times=2, vel=-22).hit('triangle', 'o.....', at=b, step=1, times=8, vel=-24)
    pc_.hit('gong', 'o', at=c, vel=-36).hit('cymbal', 'o', at=a2, vel=-14).hit('marktree.desc', 'x', at=b - 1, vel=-44)

    ti = s.part('timpani', 'timpani', mix=-14, pan=0.1, send=-7)
    ti.play('f#2:3 | r:2 c#3:1 | f#2:3 | r:3 | b2:3 | c#3:3 | r:3 | c#3:2 c#3:1 | f#2:3 | r:3 | d3:3 | c#3:3 | b2:3 | r:3 | c#3:3 | c#3:1 c#3 c#3 |', a2, 62)
    return s
