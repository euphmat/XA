"""牙を研ぐ者たち（通常の戦闘、地下1階から10階）。"""
from song import Prog, Song, amp
from tracks.drums import beat

A = '''e5:1.5 b4:.5 e5 f#5 g5:1 | g5:1.5 f#5:.5 e5:1 c5 | f#5:1.5 e5:.5 d5:1 a4 | b4:2 d5:1 f#5 |
       g5:1.5 f#5:.5 g5 a5 b5:1 | a5:1 g5:.5 e5 c5:1 e5 | a5:1.5 g5:.5 f#5:1 d5 | e5:2 d#5 |'''
A2 = '''e5:1.5 b4:.5 e5 f#5 g5:1 | g5:1.5 f#5:.5 e5:1 c5 | f#5:1.5 e5:.5 d5:1 a4 | b4:2 d5:1 f#5 |
        g5:1.5 f#5:.5 g5 a5 b5:1 | c6:1 b5:.5 g5 e5:1 g5 | f#5:1.5 g5:.5 a5:1 f#5 | e5:3 r:1 |'''
B = '''e5:3 g5:1 | d5:3 b4:1 | c5:2 b4:1 a4 | b4:3 g4:1 | e5:2 d5:1 c5 | f#5:3 e5:1 | d#5:2 f#5 | b4:3 r:1 |'''
C = '''c5:1 e5 a5:1.5 g5:.5 | g5:2 e5:1 b4 | a5:1.5 g5:.5 f5:1 c5 | e5:3 d5:1 | f5:1.5 e5:.5 d5:1 a5 | g5:1 e5 c5 e5 | f#5:2 e5 | d#5:2 b4:1 d#5 |'''
CA = 'Em:4 | C:4 | D:4 | Bm:4 | Em:4 | C:4 | Am:2 D:2 | B7sus4:2 B7:2 |'
CA2 = 'Em:4 | C:4 | D:4 | Bm:4 | Em:4 | C:4 | D:4 | Em:4 |'
CB = 'C:4 | G/B:4 | Am7:4 | Em:4 | C:4 | D:4 | B/D#:4 | B7:4 |'
CC = 'Am:4 | Em/G:4 | F:4 | C/E:4 | Dm7:4 | Am/C:4 | B7sus4:4 | B7:4 |'
CD = 'Em:4 | Em:4 | F/E:4 | Em:4 | Em:4 | Em:4 | F/E:4 | B7:4 |'
R = {'C': 'C', 'G/B': 'G', 'Am7': 'Am', 'B/D#': 'B', 'Em/G': 'Em', 'C/E': 'C', 'Dm7': 'Dm', 'Am/C': 'Am', 'B7sus4': 'B', 'B7': 'B', 'F/E': 'Em'}


def roots(text):
    """転回形を除いた、根音と5度のための進行。"""
    return ' '.join(t if t == '|' else R.get(t.split(':')[0], t.split(':')[0]) + ':' + t.split(':')[1] for t in text.split())


def make():
    s = Song('battle1', '牙を研ぐ者たち', 164, intro=16, length=240, hall=1.7, lufs=-16.5, tone='drive')
    a, a2, b, c, d, a3, b2, end = 16, 48, 80, 112, 144, 176, 208, 240
    P = s.prog
    TX = {0: 'Em:4 | Em:4 | C:4 | B7:4 |', a: CA, a2: CA2, b: CB, c: CC, d: CD, a3: CA, b2: CB, end: 'Am:4 | C:4 | D:4 | B7:4 |'}
    pr = {t: P(x, t) for t, x in TX.items()}
    rt = {t: Prog(roots(x), 4, t) for t, x in TX.items()}
    s.melody = ('violins', 'trumpet', 'horns')

    dr = s.part('drums', None, mix=-3.5, send=-17, comp=(-22, 2.2, 0.02, 0.12))
    dr.hit('crash', 'X', at=0).hit('kick', 'X..X..X...X..X..', at=0, times=3).hit('snare', '....x.......x...', at=0, times=3, vel=-6).hit('hh', 'x.x.x.x.x.x.x.x.', at=0, times=3, vel=-12, choke='hh')
    dr.hit('snare', 'X.xxX.xxXxxxXXXX', at=12, vel=-6).hit('kick', 'X...X...X.X.X.X.', at=12)
    K = ['X.....x.X.x.....', 'X.....x.X.x...x.']
    beat(dr, a, 8, K, fill='snare')
    beat(dr, a2, 8, K, vel=4, fill='tom')
    beat(dr, b, 8, ['X.......x.x.....', 'X.....x...x.....'], cym='ride', fill='snare')
    beat(dr, c, 8, ['X.........x.....', 'X.....x...x.....'], snare='........X.......', cym='ride', ride='x...x...x...x...', vel=-6, fill='long')
    beat(dr, d, 8, 'X..x..x.X..x..x.', snare='....x.......x...', cym=None, vel=0, fill='long')
    dr.hit('tom.lo', 'x..x..x.x..x..x.', at=d, times=7, vel=-10).hit('hh', 'x.x.x.x.x.x.x.x.', at=d, times=7, vel=-20, choke='hh')
    beat(dr, a3, 8, K, vel=6, fill='tom')
    beat(dr, b2, 8, ['X.....x.X.x.....', 'X.x...x.X.x...x.'], cym='ride', vel=6, fill='snare')
    beat(dr, end, 4, ['X.....x.X.x.....', 'X.....x.X.x...x.'], vel=2, fill='long')

    pc = s.part('percussion', None, mix=-9, send=-9)
    pc.hit('taiko', 'X...x.x.', at=0, step=.5, times=4).hit('bigdrum', 'X', at=0).hit('cymbal.swell', 'x', at=a - 4.9, vel=-20)
    for t in (a, b, a3, b2):
        pc.hit('clash', 'x', at=t, vel=-14).hit('bigdrum', 'X', at=t)
    for t in (b, c, a3, end):
        pc.hit('cymbal.swell2', 'x', at=t - 2.05, vel=-14)
    pc.hit('taiko', 'X..x..x.X..x..x.', at=d, step=.25, times=8, vel=-6).hit('taiko.hi', '....o.......o.oo', at=d, step=.25, times=8)
    pc.hit('taiko', 'X.......x...x...', at=c, step=.25, times=7, vel=-10)
    pc.hit('tambourine', '....o.......o...', at=a2, times=8).hit('tambourine', '....o.......o...', at=a3, times=8)

    ti = s.part('timpani', 'timpani', mix=-11, pan=0.08, send=-9)
    ti.play("e2:1! e2:.5 e2 e2:1 b2 | e2:1! e2:.5 e2 e2:1 b2 | c3:1! c3:.5 c3 c3:1 g2 | b2:.5! b2 b2 b2 b2 b2 b2 b2 |", 0, 86)
    for t in (a, a3):
        ti.play("e2:2! r:1 b2:.5 b2 | c3:2 r:2 | d3:2 r:2 | b2:1 r b2:.5 b2 b2:1 | e2:2 r:1 b2:.5 b2 | c3:2 r:2 | a2:2 d3 | b2:.5 b2 b2 b2 b2 b2 b2 b2 |", t, 82)
    for t in (b, b2):
        ti.play("c3:3! c3:1 | b2:3 b2:1 | a2:3 a2:1 | e2:3 e2:1 | c3:3 c3:1 | d3:3 d3:1 | d#3:2 d#3 | b2:.5 b2 b2 b2 b2 b2 b2 b2 |", t, 84)

    ba = s.part('bass', 'bass.pick', mix=-4, pan=0.0, width=0.3, send=-40, comp=(-24, 3, 0.01, 0.1), eq=[('pk', 80, 1.5, .9), ('pk', 800, 2, .8)])
    drv = "1:.5! 1:.5 1:.5 1:.5 1:.5! 1:.5 8:.5 1:.5"
    for t in (0, a, a2, a3, b2, end):
        ba.bass(rt[t], 'e1', drv, 88)
    ba.bass(pr[b], 'e1', "1:1.5! 1:.5 1:.5 1:.5 8:.5 1:.5", 86)
    ba.bass(pr[c], 'e1', '1:2.5 1:.5 5:1', 80)
    ba.bass(rt[d], 'e1', "1:.75! 1:.75 1:.5 1:.75! 1:.75 8:.5", 92)

    gt = s.part('guitar', [('eguitar', 0, 0), ('eguitar', -2, 7)], mix=-9.5, pan=-0.25, send=-16, fx=amp(24), eq=())
    g2 = s.part('guitar2', [('eguitar', 0, 0), ('eguitar', -2, 7)], mix=-10.5, pan=0.55, send=-16, human=0.012, fx=amp(22, 1))
    for g, w in ((gt, 0), (g2, -4)):
        for t in (0, a, a2, a3, end):
            g.bass(rt[t], 'e2', "1:1!  1':.5 1':.5 1':.5 1':.5 1:1", 92 + w)
        g.bass(rt[b2], 'e2', '1:3 1:1', 96 + w)
        g.bass(rt[b], 'e2', '1:4', 88 + w)
        g.bass(rt[d], 'e2', "1':.75! 1':.75 1':.5 1':.75! 1':.75 1':.5", 100 + w)

    os = s.part('ostinato', [('violins.spic', 0, 0), ('violas.spic', -2, -12)], mix=-6, pan=-0.22, send=-11, human=0.004)
    for t, v in ((0, 84), (a, 72), (a2, 78), (a3, 88), (end, 82)):
        os.arp(pr[t], 'b4', 'd#6', [0, 1, 2, 1, 0, 1, 2, 1], .5, v, accent=(0, 3, 6))
    os.arp(pr[c], 'b3', 'c5', [0, 1, 2, 3, 2, 1, 2, 1], .5, 70, accent=(0,))
    os.arp(pr[d], 'b3', 'e5', [0, 0, 1, 0, 0, 2, 0, 0, 3, 0, 0, 2, 0, 0, 1, 0], .25, 84, accent=(0, 5, 8, 13))
    lo = s.part('gallop', [('cellos.spic', 0, 0), ('basses.spic', -4, -12)], mix=-7, pan=0.3, send=-12, human=0.004)
    for t, v in ((0, 92), (a, 84), (a2, 88), (a3, 94), (end, 90)):
        lo.bass(pr[t], 'e2', '1:.5! 1:.25 1:.25 1:.5 5:.5 1:.5! 1:.5 5:.5 1:.5', v)
    lo.bass(pr[b], 'e2', '1:.5! 5:.5 8:.5 5:.5', 78)
    lo.bass(pr[d], 'e2', '1:.75! 1:.75 1:.5 1:.75! 1:.75 5:.5', 96)

    vi = s.part('violins', ['violins', ('violins', -4, 12)], mix=0.5, pan=-0.33, send=-9, legato=True, swell=2, eq=[('hs', 5000, 1.5)])
    vi.play(A2, a2, 96)
    vi.play(B, b, 92)
    vi.play(C, c, 90)
    vi.play(A, a3, 106)
    vi.play(B, b2, 106)
    vi.play('c5:2 e5 | g5:2 e5 | f#5:2 a5 | b5:2 a5:1 f#5 |', end, 100)

    tp = s.part('trumpet', ['trumpet'], mix=-1.5, pan=0.1, send=-9, legato=True, swell=2, short='trumpet.stac', unison=2, spread=5)
    tp.play("e4:.5' b4' r:1 e4:.5' b4' d5:1 | r:2 b4:.5' b4' d5' e5' | r:2 e5:.5' e5' d5' c5' | b4:1! b4:.5' b4' d#5:1! f#5! |", 0, 92)
    tp.play(A, a, 94)
    tp.play("r:4 | r:2 e4:.5' g4' c5:1 | r:4 | r:2 f#4:.5' b4' d5:1 | r:4 | r:2 g4:.5' c5' e5:1 | r:4 | b4:.5' b4' b4' b4' e5:2! |", a2, 84)
    tp.play("r:4 | r:2.5 e5:.5' e5' f#5' | r:4 | r:2.5 b4:.5' b4' b4' | e5:1! r:2 e5:.5' e5' | r:4 | f5:1! r:2 f5:.5' f5' | f#5:1.5! d#5:.5 b4:1 f#5 |", d, 96)
    tp.play(A, a3, 98)
    tp.play('r:4 | r:4 | r:4 | r:4 | g5:2 g5 | a5:3 f#5:1 | f#5:2 b5 | a5:2 f#5 |', b2, 96)

    ho = s.part('horns', ['horn'], mix=-3, pan=-0.2, send=-7, legato=True, swell=3, unison=3, spread=6)
    ho.play('e3:4 | b3:2 g3 | c4:2 e4 | f#4:3 d#4:1 |', 0, 88)
    ho.play('b3:4 | c4:3 e4:1 | d4:3 f#4:1 | f#4:3 d4:1 | e4:4 | g4:3 e4:1 | e4:2 f#4 | f#4:2 d#4 |', a2 - 32, 74)
    ho.play('g4:3 e4:1 | e4:2 g4 | f#4:3 a4:1 | f#4:4 | g4:3 b4:1 | g4:4 | a4:3 f#4:1 | g4:3 r:1 |', a2, 84)
    ho.play(B, b, 98, up=-12)
    ho.play('r:4 | r:4 | a3:2 c4 | g3:3 r:1 | a3:2 d4 | c4:4 | e4:4 | f#4:2 a4 |', c, 72)
    ho.play('b3:4 | g4:3 f#4:1 | a4:3 f4:1 | e4:4 | b3:2 e4 | g4:2 b4 | a4:2 c5 | b4:2 a4:1 f#4 |', d, 96)
    ho.play('g4:3 e4:1 | e4:2 g4 | f#4:3 a4:1 | f#4:4 | b4:3 g4:1 | g4:4 | a4:2 f#4 | f#4:4 |', a3, 92)
    ho.play(B, b2, 106, up=-12)
    ho.play('a3:2 c4 | e4:2 g4 | f#4:2 a4 | b4:4 |', end, 94)

    br = s.part('brass', ['trombone', ('tuba', -3, -12)], mix=-5.5, pan=0.16, send=-9, swell=2)
    br.play("e3:.5!' e3' r:1 e3:.5' e3' g3:1 | e3:.5!' e3' r:1 e3:.5' e3' b3:1 | c3:.5!' c3' r:1 c3:.5' c3' g3:1 | b2:1! b2:.5' b2' b2:1! b2! |", 0, 94)
    for t, v in ((a2, 80), (a3, 96)):
        br.bass(rt[t], 'g2', "1:.5!' r:1 1:.5' r:1 1:1", v)
    br.bass(pr[b2], 'g2', '1:4', 90)
    br.bass(rt[d], 'e2', "1:.5!' r:.25 1:.5' r:.25 1:.5' r:2", 98)
    br.bass(pr[end], 'g2', '1:2 1:2', 92)

    va = s.part('strings', ['violas', ('cellos', -2, 0)], mix=-8, pan=0.2, send=-9, legato=True, swell=2)
    va.pad(pr[b], 'c3', 'g4', 3, 76)
    va.pad(pr[c], 'c3', 'g4', 3, 76)
    va.pad(pr[b2], 'c3', 'g4', 3, 92)
    va.pad(pr[a3], 'b2', 'f#4', 3, 84)

    wd = s.part('winds', [('flute', 0, 0), ('piccolo', -5, 12), ('clarinet', -3, 0)], mix=-6.5, pan=0.06, send=-9, legato=True)
    wd.play('r:4 | r:2 e5:.25 f#5 g5 a5 b5 c6 d6 e6 | r:4 | r:2 b4:.25 c#5 d5 e5 f#5 g5 a5 b5 | r:4 | r:2 c5:.25 d5 e5 f#5 g5 a5 b5 c6 | r:4 | r:2 b4:.25 c5 d#5 e5 f#5 g5 a5 b5 |', a, 78)
    wd.play('r:4 | r:4 | r:4 | r:2 g5:.25 f#5 e5 d5 c5 b4 a4 g4 | r:4 | r:4 | r:4 | b4:.25 c5 d#5 f#5 b4 d#5 f#5 a5 d#5 f#5 a5 b5 f#5 a5 b5 d#6 |', b, 80)
    wd.play('r:4 | r:2 e5:.25 f#5 g5 a5 b5 c6 d6 e6 | r:4 | r:2 b4:.25 c#5 d5 e5 f#5 g5 a5 b5 | r:4 | r:2 c5:.25 d5 e5 f#5 g5 a5 b5 c6 | r:4 | r:2 b4:.25 c5 d#5 e5 f#5 g5 a5 b5 |', a3, 88)
    wd.play('r:4 | r:4 | r:4 | b4:.25 c5 d#5 f#5 b4 d#5 f#5 a5 d#5 f#5 a5 b5 f#5 a5 b5 d#6 |', end, 86)
    return s
