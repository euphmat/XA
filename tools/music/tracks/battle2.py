"""影を裂く刃（通常の戦闘、地下11階以降）。独奏ヴァイオリンとチェンバロを加えた、速い短調の曲。"""
from song import Prog, Song, amp
from tracks.drums import beat

A = '''c5:.5 f5 g5 g#5:1 g5:.5 f5:1 | c#5:.5 f5 g5 g#5:1 g5:.5 f5:1 | a#5:1.5 g#5:.5 g5:1 d#5 | d5:.5 d#5 g5:2 r:1 |
       c5:.5 f5 g5 g#5:1 a#5:.5 c6:1 | a#5:1.5 g#5:.5 f5:1 c#5 | g#5:1 f5 g5 a#5 | f5:2 e5 |'''
A2 = '''c5:.5 f5 g5 g#5:1 g5:.5 f5:1 | c#5:.5 f5 g5 g#5:1 g5:.5 f5:1 | a#5:1.5 g#5:.5 g5:1 d#5 | d5:.5 d#5 g5:2 r:1 |
        c5:.5 f5 g5 g#5:1 a#5:.5 c6:1 | c#6:1.5 c6:.5 a#5:1 f5 | g5:1 a#5 g5 e5 | f5:3 r:1 |'''
# 4度ずつ進む和音の上で、同じ形を下げながら繰り返す
B = '''f5:1.5 g5:.5 g#5:1 c#5 | c#5:1 a#4 d#5 g5 | d#5:1.5 f5:.5 g5:1 c5 | c5:1 g#4 c#5 f5 |
       c#5:1.5 d#5:.5 f5:1 a#4 | g5:1 e5 c5 a#4 | g#4:1 c5 f5 g#5 | g5:2 e5 |'''
CA = 'Fm:4 | Db:4 | Eb:4 | Cm:4 | Fm:4 | Bbm:4 | Db:2 Eb:2 | C7sus4:2 C7:2 |'
CA2 = 'Fm:4 | Db:4 | Eb:4 | Cm:4 | Fm:4 | Bbm:4 | C7:4 | Fm:4 |'
CB = 'Bbm7:4 | Eb7:4 | Abmaj7:4 | Dbmaj7:4 | Gm7b5:4 | C7:4 | Fm:4 | C7:4 |'
CC = 'Fm:4 | Fm:4 | Gb:4 | Fm:4 | Db/F:4 | Bbm/F:4 | Gb:4 | C7:4 |'
R = {'Db/F': 'Db', 'Bbm/F': 'Bbm', 'C7sus4': 'Csus4', 'C7': 'C', 'Bbm7': 'Bbm', 'Eb7': 'Eb', 'Abmaj7': 'Ab', 'Dbmaj7': 'Db', 'Gm7b5': 'Gdim'}


def roots(text):
    return ' '.join(t if t == '|' else R.get(t.split(':')[0], t.split(':')[0]) + ':' + t.split(':')[1] for t in text.split())


def make():
    s = Song('battle2', '影を裂く刃', 174, intro=16, length=256, hall=1.8, lufs=-16.5, tone='drive')
    a, a2, b, c, a3, b2, k, end = 16, 48, 80, 112, 144, 176, 208, 240
    P = s.prog
    TX = {0: 'Fm:4 | Db:4 | Gb:4 | C7:4 |', a: CA, a2: CA2, b: CB, c: CC, a3: CA2, b2: CB, k: 'Dbmaj7:4 | Eb:4 | Cm7:4 | Fm:4 | Dbmaj7:4 | Eb:4 | C7sus4:4 | C7:4 |', end: 'Bbm:4 | Db:4 | Gb:4 | C7:4 |'}
    pr = {t: P(x, t) for t, x in TX.items()}
    rt = {t: Prog(roots(x), 4, t) for t, x in TX.items()}
    s.melody = ('violin', 'violins', 'horns')

    dr = s.part('drums', None, mix=-3.5, send=-17, comp=(-22, 2.2, 0.02, 0.12))
    K = ['X..x..x.X..x....', 'X..x..x.X..x..x.']
    beat(dr, 0, 4, K, fill='snare')
    beat(dr, a, 8, K, fill='snare')
    beat(dr, a2, 8, K, vel=4, cym='ride', fill='tom')
    beat(dr, b, 8, ['X...x.x...x.x...', 'X...x.x...x.x.x.'], cym='ride', vel=2, fill='long')
    beat(dr, c, 8, ['X.....x...x.....', 'X.....x...x...x.'], snare='........X.......', vel=-6, fill='long')
    beat(dr, a3, 8, K, vel=6, fill='tom')
    beat(dr, b2, 8, ['X...x.x...x.x...', 'X...x.x...x.x.x.'], cym='ride', vel=6, fill='snare')
    beat(dr, k, 8, ['X.........x.....', 'X.....x...x.....'], snare='........X.......', cym='ride', ride='x...x...x...x...', vel=-4, fill='long')
    beat(dr, end, 4, K, vel=4, fill='long')

    pc = s.part('percussion', None, mix=-9.5, send=-9)
    for t in (0, a, b, a3, b2):
        pc.hit('clash', 'x', at=t, vel=-14).hit('bigdrum', 'X', at=t)
    for t in (a, b, c, a3, k, end):
        pc.hit('cymbal.swell2', 'x', at=t - 2.17, vel=-14)
    pc.hit('taiko', 'X..x..x.....x.x.', at=c, times=7, vel=-4).hit('taiko.hi', '....o.....o.....', at=c, times=7)
    pc.hit('taiko', 'X...............', at=k, times=8, vel=-6)
    pc.hit('tambourine', '..o...o...o...o.', at=a2, times=8).hit('tambourine', '..o...o...o...o.', at=a3, times=8)

    ti = s.part('timpani', 'timpani', mix=-12, pan=0.08, send=-9)
    ti.play("f2:1! f2:.5 f2 c3:1 c3 | c#3:1! c#3:.5 c#3 c#3:1 c#3 | f#2:1! f#2:.5 f#2 f#2:1 f#2 | c3:.5! c3 c3 c3 c3 c3 c3 c3 |", 0, 86)
    for t, e in ((a, 'c#3:2 d#3 | c3:.5! c3 c3 c3 c3 c3 c3 c3 |'), (a3, 'c3:2 c3 | f2:.5! f2 c3 c3 f2:1! r |')):
        ti.play("f2:3! c3:1 | c#3:3 c#3:1 | d#3:3 d#3:1 | c3:2 c3:1 c3 | f2:3! c3:1 | a#2:3 a#2:1 | " + e, t, 80)
    for t in (b, b2):
        ti.play("a#2:3! f2:1 | d#3:3 a#2:1 | g#2:3 d#3:1 | c#3:3 c#3:1 | g2:3 g2:1 | c3:3 c3:1 | f2:3 c3:1 | c3:.5! c3 c3 c3 c3 c3 c3 c3 |", t, 84)

    ba = s.part('bass', 'bass.pick', mix=-4, pan=0.0, width=0.3, send=-40, comp=(-24, 3, 0.01, 0.1), eq=[('pk', 80, 1.5, .9), ('pk', 800, 2, .8)])
    for t in (0, a, a2, a3, end):
        ba.bass(rt[t], 'e1', "1!:.5 1:.5 8:.5 1:.5 1:.5 8:.5 1:.5 8:.5", 88)
    for t in (b, b2):
        ba.bass(pr[t], 'e1', "1!:1 1:.5 5:.5 8:1 5:.5 1:.5", 88)
    ba.bass(pr[c], 'e1', "1!:.75 1:.75 1:.5 1:1 1:.5 8:.5", 90)
    ba.bass(pr[k], 'e1', '1:2.5 1:.5 5:1', 80)

    gt = s.part('guitar', [('eguitar', 0, 0), ('eguitar', -2, 7)], mix=-11, pan=0.42, send=-16, fx=amp(23))
    for t in (0, a, a2, a3, end):
        gt.bass(rt[t], 'e2', "1!:1.5 1':.5 1:1.5 1':.5", 92)
    gt.bass(rt[c], 'e2', "1'!:.75 1':.75 1':.5 1:2", 98)
    gt.bass(Prog(roots(CB).replace('Gdim', 'Bbm'), 4, b2), 'e2', '1:4', 96)

    hp = s.part('harpsichord', 'harpsichord', mix=-7, pan=0.24, send=-12)
    for t, v in ((0, 84), (a, 76), (a2, 80), (a3, 84), (end, 84)):
        hp.arp(pr[t], 'f4', 'f5', [0, 1, 2, 3, 2, 1, 2, 1], .5, v, accent=(0,))
    for t in (b, b2):
        hp.arp(pr[t], 'c4', 'c#6', [0, 2, 1, 3, 2, 4, 3, 5, 4, 5, 3, 4, 2, 3, 1, 2], .25, 78, accent=(0, 8))
    hp.arp(pr[k], 'c4', 'g5', [0, 2, 3, 4, 5, 4, 3, 2], .5, 74, accent=(0,))

    os = s.part('ostinato', [('violins.spic', 0, 0), ('violas.spic', -1, -12)], mix=-6.5, pan=-0.3, send=-11, human=0.004)
    for t, v in ((0, 88), (a, 74), (a2, 80), (a3, 90), (end, 88)):
        os.arp(pr[t], 'g4', 'c6', [0, 0, 1, 1, 2, 2, 1, 1, 0, 0, 1, 1, 3, 2, 1, 2], .25, v - 6, accent=(0, 6, 12))
    os.arp(pr[c], 'c4', 'f5', [0, 0, 0, 1, 0, 0, 1, 0, 2, 0, 0, 1, 0, 0, 3, 2], .25, 86, accent=(0, 3, 6, 8, 11, 14))
    lo = s.part('gallop', [('cellos.spic', 0, 0), ('basses.spic', -4, -12)], mix=-7.5, pan=0.34, send=-12, human=0.004)
    for t, v in ((0, 92), (a, 84), (a2, 88), (a3, 94), (end, 92)):
        lo.bass(pr[t], 'e2', '1!:.5 1:.25 1:.25 5:.5 1:.5 1!:.5 1:.5 5:.5 1:.5', v)
    for t in (b, b2):
        lo.bass(pr[t], 'e2', '1!:.5 5:.5 8:.5 5:.5', 84)
    lo.bass(pr[c], 'e2', '1!:.75 1:.75 1:.5 1!:.5 1:.5 5:.5 1:.5', 96)

    vl = s.part('violin', ['violin'], mix=-0.5, pan=-0.05, send=-10, legato=True, swell=2, eq=[('pk', 3000, 1.5, .8)])
    vl.play(A, a, 92)
    vl.play('''r:4 | r:4 | r:4 | r:2 g4:.5 c5 d#5 g5 | r:4 | r:4 | r:4 | f5:.25 g5 g#5 g5 f5 d#5 c#5 c5 a#4 c5 c#5 d#5 f5 g5 g#5 a#5 |''', a2, 88)
    vl.play('''g#5:1.5 g5:.5 f5:1 c5 | a#5:1.5 g#5:.5 g5:1 d#5 | d#5:1 g5 a#5 g5 | g#5:3 f5:1 | f5:1 g#5 c6 g#5 | a#5:1.5 g#5:.5 g5:1 d#5 | f5:1 g5 a#5 g5 | e5:3 r:1 |''', k, 88)

    vi = s.part('violins', ['violins', ('violins', -4, 12)], mix=0.3, pan=-0.33, send=-9, legato=True, swell=2, eq=[('hs', 5000, 1.5)])
    vi.play(A2, a2, 96)
    vi.play(B, b, 96)
    vi.play(A2, a3, 106)
    vi.play(B, b2, 108)
    vi.play('a#4:2 c#5 | f5:2 c#5 | f#5:2 a#5 | g5:2 e5:1 c5 |', end, 100)

    fl = s.part('winds', [('flute', 0, 0), ('piccolo', -5, 12)], mix=-7, pan=0.1, send=-9, legato=True)
    run = 'c5:.25 d5 d#5 f5 g5 g#5 a#5 c6'
    fl.play(f'r:4 | r:4 | r:4 | r:2 {run} | r:4 | r:2 a#5:.25 c6 c#6 d#6 f6:1 | r:4 | r:2 c5:.25 e5 g5 a#5 c6 a#5 g5 e5 |', a, 80)
    fl.play('r:4 | r:2 g5:.25 f5 d#5 c#5 a#4:1 | r:4 | r:2 f5:.25 d#5 c#5 c5 g#4:1 | r:4 | c5:.25 e5 g5 a#5 c6 a#5 g5 e5 c5 e5 g5 a#5 c6:1 | r:4 | c5:.25 e5 g5 c6 e5 g5 c6 e6 g5 c6 e6 g6 e6 c6 a#5 g5 |', b, 82)
    fl.play('f5:3 g5:1 | g5:3 a#5:1 | g5:3 d#5:1 | c5:4 | c#5:2 f5 | g5:2 a#5 | a#5:4 | g5:3 r:1 |', k, 70)
    fl.play(f'r:4 | r:4 | r:4 | r:2 {run} | r:4 | r:2 a#5:.25 c6 c#6 d#6 f6:1 | r:4 | r:2 {run} |', a3, 88)
    fl.play('r:4 | r:2 g5:.25 f5 d#5 c#5 a#4:1 | r:4 | r:2 f5:.25 d#5 c#5 c5 g#4:1 | r:4 | c5:.25 e5 g5 a#5 c6 a#5 g5 e5 c5 e5 g5 a#5 c6:1 | r:4 | c5:.25 e5 g5 c6 e5 g5 c6 e6 g5 c6 e6 g6 e6 c6 a#5 g5 |', b2, 90)

    ho = s.part('horns', ['horn'], mix=-3, pan=-0.2, send=-7, legato=True, swell=3, unison=3, spread=6)
    ho.play('f3:2 c4 | c#4:2 f4 | f#4:2 c#4 | e4:4 |', 0, 92)
    ho.play('c4:3 g#3:1 | f4:3 c#4:1 | d#4:3 a#3:1 | g3:4 | c4:3 f4:1 | c#4:4 | e4:2 g4 | f4:3 r:1 |', a2, 82)
    ho.play('c#4:4 | c#4:2 a#3 | c4:4 | c4:2 c#4 | a#3:4 | c4:2 e4 | c4:4 | e4:4 |', b, 84)
    ho.play('f3:3 c4:1 | d#4:2 c4 | c#4:2 a#3 | c4:4 | f3:2 g#3:1 c#4 | f4:3 c#4:1 | f#4:2 c#4 | e4:2 g4 |', c, 98)
    ho.play('c4:3 g#3:1 | f4:3 c#4:1 | d#4:3 a#3:1 | g3:4 | c4:3 f4:1 | c#4:4 | e4:2 g4 | f4:3 r:1 |', a3, 94)
    ho.play('f4:4 | g4:2 c#4 | d#4:4 | f4:4 | c#4:2 f4 | e4:4 | f4:4 | e4:2 g4 |', b2, 98)
    ho.play('g#3:4 | a#3:4 | a#3:4 | g#3:4 | g#3:4 | a#3:2 g4 | f4:4 | e4:4 |', k, 74)
    ho.play('c#4:2 f4 | g#4:2 f4 | c#4:2 f#4 | e4:2 g4 |', end, 96)

    tp = s.part('trumpet', ['trumpet'], mix=-3.5, pan=0.12, send=-9, legato=True, swell=2, short='trumpet.stac', unison=2, spread=5)
    tp.play("f4:.5' f4' r:1 f4:.5' g#4' c5:1 | c#5:.5' c#5' r:1 c#5:.5' c5' g#4:1 | f#4:.5' f#4' r:1 a#4:.5' c#5' f#5:1 | e5:1.5! c5:.5 g4:1 c5 |", 0, 94)
    tp.play("r:4 | r:2.5 c5:.5' d#5' f5' | f#5:1.5! f5:.5 d#5:1 c#5 | c5:3 r:1 | r:4 | r:2.5 c#5:.5' d#5' f5' | f#5:1.5! g#5:.5 a#5:1 f#5 | g5:2 e5 |", c, 98)
    tp.play("r:2.5 f4:.5' g#4' c5' | r:4 | r:2.5 d#4:.5' g4' a#4' | r:4 | r:2.5 f4:.5' g#4' c5' | r:4 | c5:.5' c5' c5' c5' e5:1! g5 | f5:2! r:2 |", a3, 90)
    tp.play('r:4 | r:4 | r:4 | r:4 | r:4 | e5:2 g5 | f5:2 g#5 | g5:3 r:1 |', b2, 98)
    tp.play("f4:.5' f4' r:1 a#4:.5' a#4' c#5:1 | c#5:.5' c#5' r:1 f5:.5' f5' g#5:1 | f#5:.5' f#5' r:1 a#4:.5' c#5' f#5:1 | e5:1.5! c5:.5 g4:1 c5 |", end, 96)

    br = s.part('brass', ['trombone', ('tuba', -3, -12)], mix=-6, pan=0.16, send=-9, swell=2)
    for t, v in ((0, 96), (a2, 82), (a3, 96), (end, 96)):
        br.bass(rt[t], 'f2', "1'!:.5 r:1 1':.5 r:1 1:1", v)
    br.bass(pr[c], 'e2', "1'!:.75 1':.75 1:2.5", 96)
    br.bass(pr[b2], 'f2', '1:4', 92)

    va = s.part('strings', ['violas', ('cellos', -2, 0)], mix=-8, pan=0.2, send=-9, legato=True, swell=2)
    va.pad(rt[b], 'c3', 'g#4', 3, 80)
    va.pad(rt[b2], 'c3', 'g#4', 3, 94)
    va.pad(rt[k], 'c3', 'g4', 3, 76)
    va.pad(pr[a3], 'c3', 'g4', 3, 84)
    og = s.part('organ', 'organ', mix=-12, pan=0.0, send=-8)
    og.pad(pr[c], 'c4', 'g#4', 3, 80)
    og.pad(rt[k], 'c4', 'a#4', 3, 74)
    return s
