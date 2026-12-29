"""霧雨の水郷（地下6階から10階）。雨の雫と水面を示す、ピアノを中心とした曲。"""
from song import Prog, Song

A1 = '''d5:2 a#4:1 | c5:2 a4:1 | a4:1.5 a#4:.5 c5:1 | a#4:3 | g4:1 a#4 d5 | d#5:1.5 d5:.5 c5:1 | c5:3 | a4:2 f4:1 |
        d5:2 f5:1 | g5:1 f5 c5 | d5:1.5 c5:.5 a4:1 | b4:2 d5:1 | d#5:1 d5 c5 | a#4:1.5 c5:.5 d#5:1 | d5:2 c5:1 | a4:2 r:1 |'''
CA = '''Ebmaj7:3 | F/Eb:3 | Dm7:3 | Gm7:3 | Ebmaj7:3 | Cm7:3 | F7sus4:3 | F:3 |
        Ebmaj7:3 | F/Eb:3 | Dm7:3 | G:3 | Cm7:3 | Ebm6:3 | Bb/F:3 | F:3 |'''
CB = 'Gm:3 | Dm/F:3 | Eb:3 | Bb/D:3 | Cm7:3 | F/A:3 | Bb:3 | D7/F#:3 | Gm:3 | F:3 | Eb:3 | Dm7:3 | Cm7:3 | Abmaj7:3 | F7sus4:3 | F7:3 |'
CC = 'Gbmaj7:3 | Dbmaj7/F:3 | Ebm7:3 | Abadd9:3 | Gbmaj7:3 | Dbmaj7/F:3 | Cm7b5:3 | F7:3 |'


def make():
    s = Song('area2', '霧雨の水郷', 84, meter=3, intro=6, length=168, hall=3.0, lufs=-18.5)
    a, b, a2, c = 6, 54, 102, 150
    P = s.prog
    pi = P('Ebmaj7:3 | F/Eb:3 |', 0)
    p1, pb, p2, pc = P(CA, a), P(CB, b), P(CA, a2), P(CC, c)
    s.melody = ('flute', 'cello', 'violins', 'piano.top')
    s.quiet = ('rain',)

    pn = s.part('piano', 'piano', mix=-4, pan=-0.1, width=0.8, send=-9, human=0.007)
    for p, v in ((pi, 58), (p1, 62), (p2, 68)):
        pn.arp(p, 'd#3', 'd#5', [0, 2, 3, 4, 3, 2], .5, v, dur=1.2, accent=(0,))
        pn.bass(p, 'c2', '1:3', v + 4)
    pn.arp(pb, 'd3', 'f4', [0, 2, 1, 3, 1, 2], .5, 56, dur=1.0, accent=(0,))
    pn.bass(pb, 'c2', '1:3', 62)
    pn.arp(pc, 'a3', 'c6', [0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 2], .25, 56, dur=.8, accent=(0,))
    pn.bass(pc, 'c2', '1:3', 58)

    pt = s.part('piano.top', 'piano', mix=-6, pan=0.05, width=0.8, send=-7)
    pt.play('r:3 | r:2 f5:1 |', 0, 54)
    pt.play('r:3 | r:1.5 f5:.5 c6:1 | r:3 | r:1 d6:.5 a#5 g5:1 | r:3 | r:3 | r:1 f5:.5 g5 a#5 c6 | r:3 | r:3 | r:3 | r:3 | r:1 g5:.5 b5 d6 g6 | r:3 | r:3 | r:1.5 f5:.5 a#5 d6 | c6:1 a5 f5 |', a, 58)
    pt.play(A1, a2, 66, up=12)
    pt.play('r:1 f6:1.5 a#5:.5 | r:3 | r:1 a#5:1.5 c#6:.5 | c6:2 d#6:1 | r:1 f6:1.5 a#5:.5 | r:3 | r:1 d#6:1 a#5 | a5:3 |', c, 58)

    fl = s.part('flute', ['flute'], mix=-1.5, pan=0.12, send=-6, legato=True, swell=4)
    fl.play(A1, a, 74, up=12)
    fl.play('r:3 | r:3 | r:3 | r:1 f5:.5 a#5 d6:1 | r:3 | r:3 | r:3 | r:3 | d6:3 | c6:3 | a#5:2 g5:1 | a5:3 | r:3 | r:3 | r:3 | r:1 c6:.5 d#6 f6 a5 |', b, 62)
    fl.play('r:3 | r:3 | r:3 | r:3 | r:3 | r:3 | a#5:2 f#5:1 | a5:2 f5:1 |', c, 62)

    vc = s.part('cello', ['cello'], mix=-1.5, pan=0.22, send=-7, legato=True, swell=3)
    vc.play('''g3:1 a#3 d4 | f4:1.5 d4:.5 a3:1 | a#3:1 d#4 g4 | f4:3 | d#4:1 d4 c4 | c4:1 a3 f4 | d4:3 | c4:1 d4 a3 |
               a#3:1 d4 g4 | a4:2 f4:1 | g4:1.5 f4:.5 d#4:1 | d4:1 f4 a4 | g4:2 d#4:1 | c5:2 g4:1 | a#4:2 g4:1 | a4:2 r:1 |''', b, 82)
    vc.play('r:3 | r:3 | r:3 | r:3 | g3:2 d4:1 | c4:2 g3:1 | f3:2 g3:1 | a3:2 c4:1 | d4:2 a#3:1 | a3:3 | d4:2 a3:1 | b3:3 | g3:2 a#3:1 | c4:2 a#3:1 | f3:2 a#3:1 | c4:2 r:1 |', a2, 64)

    vi = s.part('violins', ['violins'], mix=-2.5, pan=-0.32, send=-6, legato=True, swell=3)
    vi.play('r:3 | r:3 | r:3 | r:3 | r:3 | r:3 | r:3 | r:3 | a#4:3 | a4:3 | a4:3 | b4:3 | g4:3 | f#4:3 | f4:3 | f4:3 |', a, 46)
    vi.play('r:3 | r:3 | r:3 | r:3 | r:3 | r:3 | r:3 | r:3 | d5:3 | c5:3 | a#4:3 | a4:3 | d#5:3 | d#5:3 | d#5:3 | c5:2 r:1 |', b, 60)
    vi.play(A1, a2, 78, up=12)
    vi.play('c#5:3 | c5:3 | a#4:3 | c5:3 | c#5:3 | c5:3 | c5:3 | c5:3 |', c, 46)

    va = s.part('strings', ['violas'], mix=-7, pan=0.15, send=-6, legato=True, swell=2, attack=0.12)
    va.pad(p1, 'c3', 'f4', 2, 42)
    va.pad(pb, 'c3', 'd4', 3, 54)
    va.pad(p2, 'c3', 'f4', 3, 58)
    va.pad(Prog('Gb:3 | Db/F:3 | Ebm:3 | Ab:3 | Gb:3 | Db/F:3 | Cm7b5:3 | F7:3 |', 3, c), 'c#3', 'f4', 3, 48)

    lo = s.part('low', ['cellos', ('basses', -4, 0)], mix=-6, pan=0.3, send=-9, legato=True, swell=2)
    lo.bass(pb, 'c2', '1:3', 58)
    lo.bass(p2, 'c2', '1:3', 62)
    lo.bass(pc, 'c2', '1:3', 54)

    bw = s.part('bowed', ['vibraphone.bow'], mix=-13, pan=-0.2, send=-3, legato=False)
    bw.play('a#4:3 | c5:3 |', 0, 60)

    for i, n in enumerate(('f5', 'c5', 'a#4', 'c5', 'f5', 'c5', 'a#4', 'a4')):
        bw.add(c + i * 3, 3, n, 60)

    # 雨の雫。拍から外れた、短く高い音とする
    rn = s.part('rain', [('vibraphone', 0, 0)], mix=-12, pan=0.35, send=-4, human=0.02)
    import random
    r = random.Random(7)
    for p, v in ((pi, 46), (p1, 46), (pb, 38), (p2, 50), (pc, 50)):
        for t, d, ch in p.items:
            up = [q for q in range(70, 89) if q % 12 in ch.tones]
            for k in range(6):
                if r.random() < 0.55:
                    u = t + k * .5 + (.25 if r.random() < .3 else 0)
                    rn.add(u, .5, r.choice([q for q in up if s.free(u, q)]), v + r.randrange(-8, 9))
    pz = s.part('drops', [('violins.pizz', 0, 0)], mix=-15, pan=-0.4, send=-6)
    for p in (p1, p2):
        for t, d, ch in p.items:
            up = [q for q in range(67, 84) if q % 12 in ch.tones]
            for k in (1, 2.5) if int(t / 3) % 2 else (1.5, 2):
                pz.add(t + k, .5, r.choice([q for q in up if s.free(t + k, q)]), 54)

    pc_ = s.part('percussion', None, mix=-17, send=-5)
    pc_.hit('triangle', 'o.....', at=a, step=1, times=8, vel=-24).hit('cymbal.swell', 'x', at=a2 - 4.5, vel=-40).hit('marktree', 'x', at=c - 1, vel=-40).hit('triangle', 'o.....', at=a2, step=1, times=8, vel=-20)
    return s
