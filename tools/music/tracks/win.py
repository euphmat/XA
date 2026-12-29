"""実りの帰路（勝利の画面）。勝利の効果音に続けて再生する。"""
from song import Song

M = '''c4:1.5 g4:.5 a4:1 e4 | f4:1 g4:.5 f4 d4:2 | e4:1.5 g4:.5 c5:1 d5 | e5:1.5 d5:.5 b4:2 |
       a4:1.5 c5:.5 f5:1 e5 | d5:1 e5:.5 d5 b4:1 g4 | c5:1.5 g4:.5 a4:1 e4 | f4:1 d4 c4:2 |'''
B = '''a4:1.5 b4:.5 c5:1 e5 | d5:2 b4:1 g4 | a4:1.5 g4:.5 f4:1 a4 | g4:3 e4:1 | f4:1.5 g4:.5 a4:1 c5 | b4:1 g4 c5 e5 | d5:2 c5:1 a4 | b4:2 d5 |'''


def make():
    s = Song('win', '実りの帰路', 116, intro=8, length=96, hall=2.0, lufs=-18, tone='full')
    a, b, a2 = 8, 40, 72
    P = s.prog
    p0 = P('C:4 | F/C:2 G/C:2 |', 0)
    p1 = P('C:2 Am:2 | F:2 G:2 | C/E:2 Am:1 G/B:1 | C:2 G:2 | F:4 | G:4 | C:2 Am:2 | Dm7:1 G7:1 C:2 |', a)
    p2 = P('Am:4 | Em/G:4 | F:4 | C/E:4 | Dm7:4 | G:2 C:2 | D7/F#:4 | G:4 |', b)
    p3 = P('C:2 Am:2 | F:2 G:2 | C/E:2 Am:1 G/B:1 | C:2 G:2 | F:4 | G:4 | C:2 Am:2 | Dm7:1 G7:1 C:2 |', a2)
    s.melody = ('violins', 'flute', 'horns')
    ho = s.part('horns', ['horn'], mix=-3.5, pan=-0.2, send=-7, legato=True, swell=2, unison=2)
    ho.play("g3:.5' g3' c4:1 e4 g4 | a4:2 g4:1 f4 |", 0, 88)
    ho.play('g3:2 c4 | c4:2 b3 | c4:3 d4:1 | g4:2 d4 | c4:4 | d4:2 f4 | e4:2 c4 | f4:1 f4 e4:2 |', a, 72)
    ho.play('r:4 | r:4 | r:4 | r:4 | a3:2 c4 | d4:2 g4 | f#4:4 | g4:4 |', b, 78)
    ho.play(M, a2, 88)
    fl = s.part('flute', ['flute'], mix=-2, pan=0.1, send=-7, legato=True, swell=3)
    fl.play(M, a, 78, up=12)
    fl.play('e5:3 a5:1 | g5:3 e5:1 | c5:2 f5 | e5:3 g5:1 | a5:2 f5 | d5:2 g5 | a5:2 f#5 | g5:1 a5:.5 b5 c6 d6 e6 f6 |', b, 72)
    fl.play('r:4 | r:2 g5:.5 a5 b5 d6 | r:4 | r:2 g5:.5 a5 b5 d6 | c6:2 a5 | b5:2 d6 | r:4 | r:2 e6:2 |', a2, 78)
    vi = s.part('violins', ['violins'], mix=-0.5, pan=-0.33, send=-8, legato=True, swell=3)
    vi.play('r:4 | r:2 b4:.5 c5 d5 e5 |', 0, 78)
    vi.play('e4:2 e4 | f4:2 g4 | g4:2 a4:1 b4 | c5:2 b4 | c5:4 | b4:4 | e4:2 e4 | f4:1 f4 g4:2 |', a, 54)
    vi.play(B, b, 88)
    vi.play(M, a2, 94, up=12)
    cl = s.part('clarinet', ['clarinet'], mix=-6, pan=0.2, send=-9, legato=True, swell=2)
    cl.play('g4:2 a4:1 e4 | a4:2 g4 | g4:2 a4:1 b4 | g4:2 g4 | a4:4 | g4:2 f4 | g4:2 a4 | a4:1 b4 g4:2 |', a, 62)
    cl.play('c4:1 e4 a4 c5 | b4:1 g4 e4 g4 | a4:1 f4 c4 f4 | g4:1 e4 c4 e4 | f4:1 d4 a4 f4 | d4:1 g4 e4 g4 | f#4:1 a4 d4 f#4 | g4:1 b4 d4 g4 |', b, 58)
    va = s.part('strings', ['violas', ('cellos', -2, 0)], mix=-8, pan=0.22, send=-9, legato=True, swell=2)
    for p, v in ((p0, 60), (p1, 56), (p2, 68), (p3, 76)):
        va.pad(p, 'c3', 'e4', 3, v)
    pz = s.part('pizz', [('violins.pizz', 0, 12), ('violas.pizz', -2, 0)], mix=-9, pan=-0.1, send=-10)
    for p, v in ((p1, 66), (p3, 72)):
        pz.arp(p, 'c4', 'g4', [None, 1, 2, 1], .5, v, dur=.4)
    lo = s.part('low', [('cellos.pizz', 0, 0), ('basses.pizz', -1, -12)], mix=-5, pan=0.3, send=-12)
    lo.play('c3:1 g2 c3 g2 | c3:1 g2 c3 g2 |', 0, 84)
    lo.bass(p1, 'f2', '1:1 5:1', 80)
    lo.bass(p2, 'f2', '1:1.5 1:.5 5:1 1:1', 80)
    lo.bass(p3, 'f2', '1:1 5:1', 88)
    ha = s.part('harp', 'harp', mix=-9, pan=0.38, send=-8)
    ha.arp(p2, 'c4', 'c6', [0, 1, 2, 3, 4, 3, 2, 1], .5, 72, accent=(0,))
    ha.play('g3:.25 a3 b3 c4 d4 e4 f4 g4 a4 b4 c5 d5 e5 f5 g5 a5', a2 - 4, 76)
    gl = s.part('glock', 'glockenspiel', mix=-14, pan=-0.35, send=-8)
    gl.play('c6:1 r:2 e6:1 | f6:1 r:3 | e6:1 r:2 d6:1 | c6:1 r:3 | f6:1 r:3 | d6:1 r:3 | c6:1 r:2 e6:1 | r:2 c6:2 |', a2, 64)
    dr = s.part('percussion', None, mix=-10, send=-9)
    dr.hit('ropesnare', 'x..xx.x.x..xx.xx', at=0, times=2, vel=-22).hit('ropesnare', 'x..-x.-.x..-x.x.', at=a, times=8, vel=-30).hit('ropesnare', 'x..-x.-.x..-x.x.', at=a2, times=8, vel=-22)
    dr.hit('tambourine', '....o.......o...', at=a, times=8, vel=-10).hit('tambourine', '..o...o...o...o.', at=b, times=8, vel=-16).hit('tambourine', '....o.......o...', at=a2, times=8)
    dr.hit('bigdrum', 'x', at=0, vel=-12).hit('bigdrum', 'o.......o.......', at=a, times=8, vel=-10).hit('bigdrum', 'o.......o.......', at=a2, times=8).hit('clash', 'o', at=a2, vel=-14).hit('cymbal.swell2', 'x', at=a2 - 1.45, vel=-26).hit('triangle', 'o.......o.......', at=b, times=8, vel=-16)
    ti = s.part('timpani', 'timpani', mix=-13, pan=0.08, send=-8)
    ti.play("c3:1 g2:.5 g2 c3:1 g2 | c3:1 g2:.5 g2 g2:1 g2 |", 0, 80)
    ti.play("c3:2 a2 | f2:2 g2 | r:2 a2:1 g2 | c3:2 g2 | f2:3 f2:1 | g2:3 g2:1 | c3:2 a2 | g2:1 g2 c3:2 |", a2, 72)
    return s
