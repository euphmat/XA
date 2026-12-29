"""樹心の聖域（地下21階から25階）。主題を短調に改め、聖歌の声と鐘で荘厳さを示す曲。"""
from song import Song

A1 = '''d4:1.5 a4:.5 a#4:1 f4 | g4:1 a4:.5 g4 e4:2 | f4:1.5 a4:.5 d5:1 c5 | a#4:3 a4:1 |
        g4:1.5 a#4:.5 d5:1 e5 | f5:1.5 e5:.5 c5:1 a4 | a#4:1 d5 c#5:1.5 d5:.5 | e5:3 r:1 |'''
A2 = '''d4:1.5 a4:.5 a#4:1 f4 | g4:1 a4:.5 g4 e4:2 | f4:1.5 a4:.5 d5:1 e5 | f5:3 d5:1 |
        d5:1.5 a#4:.5 g5:1 f5 | e5:1.5 f5:.5 g5:1 e5 | f5:1 d5 a4 c#5 | d5:4 |'''
CA = 'Dm:2 Bb:2 | Gm:2 C:2 | Dm/F:2 F/A:2 | Bb:4 | Gm7:4 | F/A:4 | Gm:2 A7:2 | A7:4 |'
CA2 = 'Dm:2 Bb:2 | Gm:2 C:2 | Dm/F:2 C/E:2 | Bb:4 | Gm:4 | C7:4 | Dm/A:2 A7:2 | D:4 |'
CB = 'Bbmaj7:4 | C:4 | Am7:4 | Dm:4 | Bbmaj7:4 | C/Bb:4 | Asus4:4 | A:4 |'
CC = 'Dm:4 | Dm/C:4 | G/B:4 | Bb:4 | F/A:4 | Gm7:4 | A7sus4:4 | A7:4 |'


def make():
    s = Song('area5', '樹心の聖域', 66, intro=16, length=128, hall=3.8, lufs=-18, dark=0.1)
    s.tempo((0, 62), (16, 66), (76, 66), (79.5, 60), (80, 66), (108, 67), (111.5, 60), (112, 62), (140, 62), (144, 66))
    a, a2, b, c = 16, 48, 80, 112
    P = s.prog
    pi = P('Dm:4 | Bb/D:4 | Dm:4 | A7sus4:2 A7:2 |', 0)
    p1, p2, pb, pc = P(CA, a), P(CA2, a2), P(CB, b), P(CC, c)
    s.melody = ('cello', 'violins', 'horns', 'flute')
    s.quiet = ()

    og = s.part('organ', [('organ', 0, 0)], mix=-7.5, pan=0.0, send=-5)
    og.pad(pi, 'g3', 'f4', 3, 60)
    og.pad(p1, 'g3', 'f4', 3, 56)
    og.pad(p2, 'g3', 'g4', 3, 66)
    og.pad(pc, 'g3', 'g4', 3, 60)
    op = s.part('pedal', ['organ.pedal'], mix=-8, pan=0.0, width=0.5, send=-8)
    op.play('d2:4 | d2:4 | d2:4 | a1:4 |', 0, 60)
    op.bass(p2, 'f1', '1:2', 64)
    op.bass(pc, 'f1', '1:4', 60)

    # 聖歌隊。1人の男声の録音を、音程、時間、位置をずらして重ねる
    ch = s.part('choir', ['voice'], mix=-6, pan=0.0, send=-4, legato=True, swell=3, unison=5, spread=9, attack=0.12, human=0.012, eq=[('hp', 90), ('pk', 2800, -2, 1)])
    ch.pad(pi, 'd3', 'd4', 2, 54)
    ch.pad(p2, 'd3', 'a#3', 2, 66)
    ch.pad(pb, 'c3', 'b3', 2, 70)
    ch.play('a3:4 | a3:4 | b3:4 | a#3:4 | a3:4 | a#3:4 | a3:4 | g3:4 |', c, 60)

    vc = s.part('cello', ['cello'], mix=-1.5, pan=0.2, send=-6, legato=True, swell=3)
    vc.play(A1, a, 84)
    vc.play('r:4 | r:4 | r:4 | r:4 | r:2 f4:1 a4 | g4:2 e4 | d4:4 | c#4:4 |', b, 72)
    vc.play('f4:3 e4:1 | d4:2 a3 | b3:2 d4 | f4:3 d4:1 | c4:3 a3:1 | a#3:2 d4 | e4:2 d4 | c#4:3 r:1 |', c, 74)

    vi = s.part('violins', ['violins'], mix=-0.5, pan=-0.34, send=-6, legato=True, swell=4)
    vi.play(A2, a2, 86, up=12)
    vi.play('a5:2 f5:1 d5 | e5:2 g5 | c6:2 b5:1 a5 | f5:4 | d5:1 f5 a5:1.5 d6:.5 | c6:2 g5 | a5:2 d6 | c#6:4 |', b, 92)
    vi.play('r:4 | r:4 | r:4 | r:4 | a4:4 | a#4:2 d5 | d5:4 | c#5:4 |', c, 52)
    v2 = s.part('violins2', ['violins'], mix=-7, pan=-0.1, send=-6, legato=True, swell=3)
    v2.pad(p1, 'a3', 'c5', 1, 46)
    v2.play('f4:2 d4 | d4:2 c4 | d4:2 g4 | f4:4 | a#4:4 | g4:2 a#4 | a4:2 g4 | f#4:4 |', a2, 66)
    v2.play('d5:4 | c5:4 | e5:4 | d5:4 | f4:2 a4 | g4:2 c5 | d5:4 | e5:4 |', b, 72)

    va = s.part('strings', ['violas'], mix=-6.5, pan=0.2, send=-7, legato=True, swell=3)
    va.pad(p1, 'd3', 'f4', 2, 50)
    va.pad(p2, 'd3', 'f4', 2, 66)
    va.pad(pb, 'd3', 'g4', 3, 74)
    va.pad(pc, 'd3', 'f4', 2, 50)

    ce = s.part('low', ['cellos', ('basses', -3, -12)], mix=-3.5, pan=0.34, send=-8, legato=True, swell=2)
    ce.play('d3:4 | d3:4 | d3:4 | a2:4 |', 0, 50)
    ce.bass(p1, 'd2', '1:2', 60)
    ce.bass(p2, 'd2', '1:2', 74)
    ce.play('a#2:4 | c3:4 | a2:4 | d3:2 c3 | a#2:4 | a#2:4 | a2:4 | a2:4 |', b, 80)
    ce.play('d3:4 | c3:4 | b2:4 | a#2:4 | a2:4 | g2:4 | a2:4 | a2:4 |', c, 58)

    ho = s.part('horns', ['horn'], mix=-4, pan=-0.24, send=-5, legato=True, swell=4, unison=2, spread=5)
    ho.play('r:4 | r:4 | r:4 | r:1 d4 f4 a#4 | a#4:3 r:1 | r:4 | r:4 | r:1 d4 f#4 a4 |', a2, 70)
    ho.play('d4:2 f4 | e4:2 g4 | g4:2 e4 | a4:3 f4:1 | d4:2 f4 | e4:4 | e4:2 d4 | e4:4 |', b, 82)

    br = s.part('brass', ['trombone', ('tuba', -3, -12)], mix=-7.5, pan=0.12, send=-6, legato=True, swell=3)
    br.play('a#2:4 | c3:4 | a2:4 | d3:4 | a#2:4 | a#2:4 | a2:4 | a2:4 |', b, 70)

    fl = s.part('flute', ['flute'], mix=-6, pan=0.1, send=-5, legato=True, swell=4)
    fl.play('r:4 | r:4 | r:4 | r:2 f6:1 d6 | r:4 | r:4 | r:4 | r:1 e5:.5 g5 a#5 c#6 e6:1 |', a, 60)
    fl.play('a5:3 g5:1 | f5:2 d5 | g5:3 b5:1 | a#5:3 r:1 | r:4 | r:4 | r:4 | r:4 |', c, 64)

    pn = s.part('piano', 'piano', mix=-7.5, pan=-0.05, width=0.8, send=-6)
    pn.arp(pi, 'd3', 'f5', [0, 1, 2, 3, 4, 5, 4, 3], .5, 52, dur=1.5, accent=(0,))
    pn.arp(p1, 'd3', 'f5', [0, 2, 3, 4, 5, 4, 3, 2], .5, 56, dur=1.5, accent=(0,))
    pn.arp(pc, 'd3', 'd6', [0, 1, 2, 3, 4, 5, 6, 7, 8, 7, 6, 5, 4, 3, 2, 1], .25, 54, dur=1.0, accent=(0,))
    ha = s.part('harp', 'harp', mix=-9, pan=0.36, send=-7)
    ha.arp(p2, 'd3', 'd6', [0, 1, 2, 3, 4, 5, 6, 5], .5, 66, accent=(0,))
    ha.arp(pb, 'c3', 'e6', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 8, 7, 6, 5, 4, 3], .25, 70, accent=(0,))

    be = s.part('bells', 'bells', mix=-10, pan=-0.2, send=-4)
    for t, n, v in ((0, 'd4', 70), (8, 'd4', 56), (a2, 'd4', 84), (a2 + 16, 'g4', 64), (b, 'f4', 80), (b + 8, 'a4', 70), (b + 16, 'f4', 80), (b + 24, 'a4', 84), (c, 'd4', 66), (c + 16, 'a4', 52)):
        be.add(t, 4, n, v)
    ti = s.part('timpani', [('timpani', 0, 0)], mix=-11, pan=0.08, send=-6)
    ti.play('d3:3 r:1 | g2:2 c3:2 | r:4 | a#2:3 a#2:1 | g2:3 g2:1 | c3:3 c3:1 | a2:2 a2:1 a2 | d3:3 r:1 |', a2, 64)
    ti.play('a#2:3 a#2:1 | c3:3 c3:1 | a2:3 a2:1 | d3:2 c3:2 | a#2:3 a#2:1 | c3:3 c3:1 | a2:2 a2:1 a2 |', b, 80)
    ti.play('a2:.25 a2 a2 a2 a2 a2 a2 a2 a2 a2 a2 a2 a2:1', b + 28, 74)
    pc_ = s.part('percussion', None, mix=-10, send=-5)
    pc_.hit('cymbal.swell', 'x', at=a2 - 4, vel=-34).hit('cymbal.swell', 'x', at=b - 4, vel=-10).hit('clash', 'x', at=b, vel=-24).hit('gong', 'x', at=c, vel=-44).hit('bigdrum', 'x', at=b, vel=-6).hit('bigdrum', 'o', at=b + 16, vel=6).hit('bigdrum', 'o', at=a2, vel=0)
    return s
