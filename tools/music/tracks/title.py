"""大樹（題名の画面）。作品全体の主題を示す曲。"""
from song import Song

# 主題。各曲で形を変えて使用する
THEME = '''d4:1.5 a4:.5 b4:1 f#4 | g4:1 a4:.5 g4 e4:2 | f#4:1.5 a4:.5 d5:1 c#5 | b4:3 a4:1 |
           g4:1.5 b4:.5 e5:1 d5 | c#5:1 d5:.5 c#5 a4:2 | b4:1 a4 g4 f#4 | e4:3 r:1 |'''
THEME2 = '''d4:1.5 a4:.5 b4:1 f#4 | g4:1 a4:.5 g4 e4:2 | f#4:1.5 a4:.5 d5:1 e5 | d5:1.5 c#5:.5 b4:2 |
            g4:1.5 b4:.5 e5:1 f#5 | g5:1.5 f#5:.5 e5:1 c#5 | d5:1.5 a4:.5 b4:1 f#4 | g4:1 e4 d4:2 |'''


def make():
    s = Song('title', '大樹', 72, intro=16, length=144, hall=2.8, lufs=-18)
    s.tempo((0, 66), (12, 72), (16, 72), (76, 72), (80, 75), (108, 76), (111, 68), (112, 74), (140, 74), (150, 70), (158, 64), (160, 72))
    a, a2, b, c, end = 16, 48, 80, 112, 144
    P = s.prog
    pi = P('D:4 | Gmaj7/D:4 | D:4 | A7sus4:4 |', 0)
    p1 = P('D:2 Bm7:2 | Em7:2 A:2 | D/F#:2 Bm:2 | Gmaj7:4 | Em7:4 | A:2 F#m7:2 | G:2 Dsus4:1 D/F#:1 | Em7:2 A7sus4:2 |', a)
    p2 = P('D:2 Bm7:2 | Em7:2 A/C#:2 | D/F#:2 G:2 | Bm:2 G:2 | Em7:2 G:2 | A7sus4:2 A7:2 | D:2 Bm7:2 | Em7:1 A7:1 D:2 |', a2)
    pb = P('Bm:4 | F#m7:4 | G:4 | D/F#:2 A/C#:2 | Bm:4 | E/G#:4 | Bb:2 C:2 | A7sus4:2 A7:2 |', b)
    pc = P('D:2 Bm7:2 | Em7:2 A/C#:2 | D/F#:2 G:2 | Bm:2 G:2 | Em7:2 G:2 | A7sus4:2 A7:2 | D:2 Bm7:2 | Em7:1 A7:1 D:2 |', c)
    pe = P('G:2 Gm6:2 | D/F#:4 | Em7:2 Gm6:2 | A7sus4:2 A7:2 |', end)
    s.melody = ('flute', 'violins', 'oboe', 'horns')

    fl = s.part('flute', ['flute'], mix=-1.5, pan=-0.1, send=-7, legato=True, swell=3)
    fl.play(THEME, a, 78, up=12)
    fl.play('r:4 | r:4 | r:4 | r:2 b5:1 d6 | e6:3 r:1 | r:4 | r:4 | r:4 |', a2, 66)
    fl.play('r:4 | r:2 e6:1 c#6 | d6:4 | r:4 | r:4 | b5:1 g#5 e6:2 | f6:2 e6 | d6:2 c#6 |', b, 68)
    fl.play(THEME2, c, 84, up=24)
    fl.play('b5:2 a#5 | a5:3 r:1 | r:4 | r:4 |', end, 64)

    ob = s.part('oboe', ['oboe'], mix=-2.5, pan=0.12, send=-8, legato=True, swell=3)
    ob.play('f#5:2 e5:1 d5 | c#5:3 a4:1 | b4:1 d5 g5:1.5 f#5:.5 | f#5:2 e5 |', b, 80)
    ob.play('r:4 | r:4 | r:1 g5:1.5 a5:.5 a#5:1 | a5:3 r:1 |', end, 68)

    vi = s.part('violins', ['violins'], mix=0, pan=-0.35, send=-8, legato=True, swell=3, eq=[('hs', 6500, 1.5)])
    vi.play('r:4 | r:4 | f#5:4 | e5:4 |', 0, 46)
    vi.play(THEME2, a2, 82, up=12)
    vi.play('r:4 | r:4 | r:4 | r:4 | d5:1 f#5 b5:1.5 a5:.5 | g#5:3 e5:1 | f5:1 d5 e5 g5 | a5:2 g5:1 e5 |', b, 88)
    vi.play(THEME2, c, 98, up=12)
    vi.play('b4:2 a#4 | a4:4 | g4:2 a#4 | b4:2 c#5 |', end, 62)

    v2 = s.part('violins2', ['violins'], mix=-7, pan=-0.12, send=-8, legato=True, swell=2)
    v2.pad(p1, 'a3', 'c#5', 2, 56)
    v2.pad(p2, 'a3', 'd5', 2, 66)
    v2.pad(pb, 'a3', 'e5', 2, 70)
    v2.play('a4:2 f#4 | e4:1 g4 e4 a4 | a4:2 b4 | f#4:2 g4 | b4:2 d5 | d5:2 c#5 | a4:2 d5 | b4:1 g4 f#4:2 |', c, 80)
    v2.pad(pe, 'g3', 'a4', 2, 56)

    va = s.part('violas', ['violas'], mix=-7, pan=0.2, send=-8, legato=True, swell=2)
    va.pad(pi, 'd3', 'a4', 2, 46)
    va.pad(p1, 'd3', 'f#4', 2, 56)
    va.pad(p2, 'd3', 'g4', 2, 66)
    va.pad(pb, 'd3', 'a4', 2, 70)
    va.pad(pc, 'd3', 'g4', 2, 78)
    va.pad(pe, 'd3', 'f#4', 2, 56)

    ce = s.part('cellos', ['cellos'], mix=-3.5, pan=0.38, send=-9, legato=True, swell=3)
    ce.pad(pi, 'd2', 'd3', 1, 48)
    ce.bass(p1, 'd2', '1:2', 58)
    ce.play('''f#3:2 d3:1 e3 | g3:1 b3 c#4 e3 | a3:2 b3:1 d4 | d4:2 b3:1 d4 |
               e4:2 d4:1 b3 | d4:2 e4:1 c#4 | f#3:2 d3 | g3:1 c#4 a3:2 |''', a2, 84)
    ce.play('b2:4 | a2:4 | g2:4 | f#2:2 a2 | b2:2 d3 | e3:4 | f3:2 g3 | a3:2 g3:1 e3 |', b, 78)
    ce.play('''a3:2 b3:1 d4 | b3:1.5 d4:.5 c#4:1 e4 | d4:2 b3:1 d4 | f#4:1 e4 d4 b3 |
               e4:1 d4 b3 d4 | d4:2 e4:1 g4 | f#4:2 d4:1 b3 | g3:1 c#4 d4:2 |''', c, 96)
    ce.play('d3:2 d3 | d3:4 | g3:2 g3 | a3:4 |', end, 60)

    ba = s.part('basses', ['basses'], mix=-5, pan=0.45, width=0.6, send=-14, legato=True)
    ba.bass(p1, 'd2', '1:2', 56)
    ba.bass(p2, 'e1', '1:2', 70)
    ba.bass(pb, 'e1', '1:4', 74)
    ba.bass(pc, 'e1', '1:2', 92)
    ba.bass(pe, 'e1', '1:4', 56)

    ho = s.part('horns', ['horn'], mix=-4.5, pan=-0.3, send=-6, legato=True, swell=3, unison=2, spread=5)
    ho.play('r:4 | r:4 | r:4 | a3:4 |', 0, 44)
    ho.play('r:4 | r:4 | r:4 | r:1 d4:1 b3 d4 | e4:3 r:1 | a4:2 g4 | f#4:2 d4:2 | b3:1 c#4 d4:2 |', a2, 62)
    ho.play('d4:2 f#4 | c#4:4 | d4:4 | d4:2 c#4 | f#4:2 d4 | e4:4 | f4:2 e4 | d4:2 c#4 |', b, 68)
    ho.play('''f#4:2 d4:1 e4 | g4:2 e4:2 | a4:2 g4 | f#4:2 d4:1 g4 |
               g4:2 b4 | a4:2 g4 | f#4:2 d4 | b3:1 c#4 d4:2 |''', c, 88)
    ho.play('d4:2 d4 | d4:4 | r:4 | r:4 |', end, 50)

    br = s.part('brass', ['trombone', ('tuba', -4, -12)], mix=-9, pan=0.15, send=-7, legato=True)
    br.pad(pb, 'e3', 'a3', 1, 50)
    br.bass(pc, 'a2', '1:2', 76)

    ha = s.part('harp', 'harp', mix=-6.5, pan=0.28, send=-9)
    up = [0, 2, 3, 4, 5, 4, 3, 2]
    ha.arp(pi, 'd3', 'e6', [0, 1, 3, 4, 6, 7, 8, 7], .5, 62)
    ha.arp(p1, 'd3', 'f#5', up, .5, 62, accent=(0,))
    ha.arp(p2, 'd3', 'f#5', [0, 2, 3, 5, 4, 5, 3, 2], .5, 66, accent=(0,))
    ha.arp(pb, 'b2', 'a5', [0, 2, 3, 4, 5, 6, 7, 6], .5, 66, accent=(0,))
    ha.arp(pc, 'd3', 'a5', [0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 3, 4, 5], .25, 66, accent=(0,))
    ha.arp(pe, 'd3', 'e6', [0, 1, 3, 4, 6, 7, 8, 7], .5, 58)

    gl = s.part('glock', [('glockenspiel', 0, 0)], mix=-14, pan=-0.4, send=-5)
    gl.play('r:4 | r:2 b5:1 f#6 | r:4 | r:4 |', 0, 56)
    gl.play('r:3 d7:1 | r:4 | r:4 | r:2 b6:1 d7 | r:4 | r:4 | r:4 | r:2 a6:1 d7 |', c, 64)
    gl.play('r:4 | r:2 a6:1 d7 | r:4 | r:2 e6:1 a6 |', end, 56)

    pc_ = s.part('percussion', None, mix=-10, send=-6)
    pc_.hit('cymbal.swell', 'x', at=a2 - 4, vel=-34).hit('cymbal.swell', 'x', at=c - 4.2, vel=0)
    pc_.hit('clash', 'x', at=c, vel=-10).hit('cymbal', 'o', at=c + 16, vel=0).hit('triangle', 'o...o...', at=a2, step=1, times=4, vel=-10)
    pc_.hit('marktree', 'x', at=b - 1, vel=-20).hit('bigdrum', 'x', at=c, vel=0).hit('bigdrum', 'o', at=c + 16)

    ti = s.part('timpani', 'timpani', mix=-10, pan=0.1, send=-8)
    ti.play('a2:.25 a2 a2 a2 a2 a2 a2 a2 a2 a2 a2 a2 a2 a2 a2 a2', c - 4, 40)
    for i, n in enumerate(ti.notes):
        n['v'] = 34 + i * 4.5
    ti.play('d3:3 a2:1 | e3:2 a2:1.5 a2:.5 | d3:3 r:1 | b2:2 g2:2 | e3:2 g2:2 | a2:1.5 a2:.5 a2:1 a2 | d3:3 r:1 | r:1 a2:1 d3:2 |', c, 84)
    return s
