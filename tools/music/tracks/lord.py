"""大樹の守り手（領域の主との戦闘）。パイプオルガンと聖歌の声を加えた曲。"""
from song import Prog, Song, amp
from tracks.drums import beat

A = '''f#5:1 b4 d5 f#5 | e5:1.5 d5:.5 c#5:1 a4 | d5:1 f#5 a5:1.5 g5:.5 | g5:1 f#5 e5 b4 | d5:1 b4 f#5 b5 | b5:1.5 a5:.5 g5:1 d5 | g5:1 e5 b5:1.5 g5:.5 | a#5:2 f#5:1 c#5 |'''
A2 = '''f#5:1 b4 d5 f#5 | e5:1.5 d5:.5 c#5:1 a4 | d5:1 f#5 a5:1.5 g5:.5 | g5:1 f#5 e5 b4 | d5:1 b4 f#5 b5 | b5:1.5 a5:.5 g5:1 d5 | c#5:1 e5 a#5 f#5 | b5:3 r:1 |'''
B = '''a5:3 f#5:1 | e5:2 c#5:1 e5 | f#5:3 d5:1 | c#5:2 a4 | b4:1 d5 g5:1.5 a5:.5 | f#5:2 a5 | g5:1 f#5 e5 d5 | c#5:2 f#5 |'''
CA = 'Bm:4 | A/C#:4 | D:4 | Em:4 | Bm/F#:4 | G:4 | Em/C#:4 | F#7:4 |'
CA2 = 'Bm:4 | A/C#:4 | D:4 | Em:4 | Bm/F#:4 | G:4 | F#7:4 | Bm:4 |'
CB = 'D:4 | A/C#:4 | Bm:4 | F#m/A:4 | G:4 | D/F#:4 | Em7:4 | F#7:4 |'
CC = 'Bm:4 | Bm/A:4 | G:4 | F#:4 | Em:4 | Bm/D:4 | Em/C#:4 | F#7:4 |'
PA = 'Bm:4 | A:4 | D:4 | Em:4 | Bm:4 | G:4 | Em:4 | F#:4 |'
PA2 = 'Bm:4 | A:4 | D:4 | Em:4 | Bm:4 | G:4 | F#:4 | Bm:4 |'
PB = 'D:4 | A:4 | Bm:4 | F#m:4 | G:4 | D:4 | Em:4 | F#:4 |'


def make():
    s = Song('lord', '大樹の守り手', 168, intro=32, length=256, hall=2.4, lufs=-16.3, tone='drive')
    a, a2, b, c, a3, b2, k, end = 32, 64, 96, 128, 160, 192, 224, 256
    P = s.prog
    pr = {t: P(x, t) for t, x in {0: 'Bm:4 | Bm:4 | G/B:4 | F#7:4 | Bm:4 | G:4 | Em:4 | F#7:4 |', a: CA, a2: CA2, b: CB, c: CC, a3: CA2, b2: CB,
                                  k: 'G:4 | A:4 | F#m7:4 | Bm:4 | Em7:4 | F#7:4 | Bm:4 | A:4 |', end: 'G:4 | A:4 | Em:4 | F#7sus4:2 F#7:2 | G:4 | A:4 | Em:4 | F#7:4 |'}.items()}
    pw = {t: Prog(x, 4, t) for t, x in {a: PA, a2: PA2, b: PB, a3: PA2, b2: PB, end: 'G:4 | A:4 | Em:4 | F#:4 | G:4 | A:4 | Em:4 | F#:4 |'}.items()}
    s.melody = ('violins', 'horns', 'violin')

    dr = s.part('drums', None, mix=-3.5, send=-16, comp=(-22, 2.2, 0.02, 0.12))
    K = ['X.....X.X..x....', 'X.....X.X..x..x.']
    dr.hit('crash', 'X', at=0).hit('kick', 'X', at=0).hit('crash', 'X', at=16)
    beat(dr, 16, 4, ['X...x...x...x...'], snare='....x..x....x.xx', cym=None, vel=-4, fill='long', crash=False)
    beat(dr, a, 8, K, fill='snare')
    beat(dr, a2, 8, K, vel=4, fill='tom')
    beat(dr, b, 8, ['X.....x.X.......', 'X.....x.X...x.x.'], cym='ride', vel=2, fill='snare')
    beat(dr, c, 8, ['X...............', 'X.........x.....'], snare='........X.......', cym=None, vel=-6, fill='long')
    beat(dr, a3, 8, K, vel=6, fill='tom')
    beat(dr, b2, 8, ['X.....x.X.x.....', 'X.....x.X.x...x.'], cym='ride', vel=6, fill='snare')
    beat(dr, k, 8, ['X.x...x.X.x...x.'], vel=4, fill='tom')
    beat(dr, end, 8, ['X...x...x...x...'], snare='....X..x....X.x.', cym='ride', vel=2, fill='long')

    pc = s.part('percussion', None, mix=-8.5, send=-8)
    for t in (0, 16, a, b, a3, b2, end):
        pc.hit('clash', 'x', at=t, vel=-12).hit('bigdrum', 'X', at=t)
    for t in (a, b, c, a3, k, end):
        pc.hit('cymbal.swell2', 'x', at=t - 2.1, vel=-14)
    pc.hit('taiko', 'X.......X..x..x.', at=16, times=4, vel=-6).hit('taiko', 'X.......x.....x.', at=c, times=8, vel=-4).hit('taiko.hi', '....o.......o..o', at=c, times=8)
    pc.hit('gong', 'x', at=c, vel=-34).hit('tambourine', '....o.......o...', at=a2, times=8).hit('tambourine', '....o.......o...', at=a3, times=8)

    ti = s.part('timpani', 'timpani', mix=-11.5, pan=0.08, send=-8)
    ti.play("b2:4! | r:4 | b2:4 | f#2:.25 f#2 f#2 f#2 f#2 f#2 f#2 f#2 f#2 f#2 f#2 f#2 f#2 f#2 f#2 f#2 | b2:1! b2:.5 b2 b2:1 f#2 | g2:1! g2:.5 g2 g2:1 g2 | e2:1! e2:.5 e2 e2:1 e2 | f#2:.5! f#2 f#2 f#2 f#2 f#2 f#2 f#2 |", 0, 86)
    for t, e in ((a, 'c#3:3 c#3:1 | f#2:.5! f#2 f#2 f#2 f#2 f#2 f#2 f#2 |'), (a2, 'f#2:3 f#2:1 | b2:.5! b2 f#2 f#2 b2:1! r |'), (a3, 'f#2:3 f#2:1 | b2:.5! b2 f#2 f#2 b2:1! r |')):
        ti.play("b2:3! f#2:1 | c#3:3 c#3:1 | d3:3 a2:1 | e2:3 e2:1 | f#2:3 f#2:1 | g2:3 g2:1 | " + e, t, 80)
    for t in (b, b2):
        ti.play("d3:3! a2:1 | c#3:3 c#3:1 | b2:3 f#2:1 | a2:3 a2:1 | g2:3 g2:1 | f#2:3 f#2:1 | e2:3 e2:1 | f#2:.5! f#2 f#2 f#2 f#2 f#2 f#2 f#2 |", t, 84)

    ba = s.part('bass', 'bass.pick', mix=-4.5, pan=0.0, width=0.3, send=-40, comp=(-24, 3, 0.01, 0.1), eq=[('pk', 80, 1.5, .9), ('pk', 800, 2, .8)])
    ba.bass(Prog('Bm:4 | G:4 | Em:4 | F#7:4 |', 4, 16), 'e1', "1!:.5 1:.5 1:.5 1:.5", 88)
    for t in (a, a2, a3, k):
        ba.bass(pr[t], 'e1', "1!:.5 1:.5 1:.5 8:.5 1!:.5 1:.5 8:.5 1:.5", 90)
    for t in (b, b2, end):
        ba.bass(pr[t], 'e1', "1!:1.5 1:.5 1:.5 5:.5 8:.5 1:.5", 90)
    ba.bass(pr[c], 'e1', '1:4', 80)

    og = s.part('organ', 'organ.loud', mix=-6, pan=0.0, send=-7)
    # 冒頭は、オルガンの速い分散和音のみで始める
    og.play('''b5:.25 f#5 d5 b4 f#5 d5 b4 f#4 d5 b4 f#4 d4 b4 f#4 d4 b3 | b5:.25 f#5 d5 b4 f#5 d5 b4 f#4 d5 b4 f#4 d4 b4 f#4 d4 b3 |
               b5:.25 g5 d5 b4 g5 d5 b4 g4 d5 b4 g4 d4 b4 g4 d4 b3 | a#5:.25 f#5 e5 c#5 f#5 e5 c#5 a#4 e5 c#5 a#4 f#4 c#5 a#4 f#4 e4 |''', 0, 90)
    og.pad(Prog('Bm:4 | G:4 | Em:4 | F#:4 |', 4, 16), 'b3', 'g4', 3, 80)
    og.pad(pr[c], 'b3', 'g4', 3, 88)
    og.pad(pw[b2], 'c#4', 'a4', 3, 84)
    og.pad(Prog('G:4 | A:4 | Em:4 | F#:4 | G:4 | A:4 | Em:4 | F#:4 |', 4, end), 'b3', 'g4', 3, 84)
    op = s.part('pedal', 'organ.pedal', mix=-8, pan=0.0, width=0.5, send=-9)
    op.play('b1:4 | b1:4 | b1:4 | f#1:4 |', 0, 90)
    op.bass(pr[c], 'f#1', '1:4', 80)

    gt = s.part('guitar', [('eguitar', 0, 0), ('eguitar', -2, 7)], mix=-10.5, pan=-0.45, send=-16, fx=amp(24))
    g2 = s.part('guitar2', [('eguitar', 0, 0), ('eguitar', -2, 7)], mix=-11, pan=0.45, send=-16, human=0.012, fx=amp(22, 1))
    for g, w in ((gt, 0), (g2, -4)):
        for t in (a, a2, a3):
            g.bass(pw[t], 'e2', "1!:1 1':.5 1':.5 1:1 1':.5 1':.5", 94 + w)
        for t in (b, b2, end):
            g.bass(pw[t], 'e2', '1!:2.5 1:1.5', 92 + w)
        g.bass(Prog('G:4 | A:4 | F#m:4 | Bm:4 | Em:4 | F#:4 | Bm:4 | A:4 |', 4, k), 'e2', "1'!:.75 1':.75 1':.5 1'!:.75 1':.75 1':.5", 98 + w)

    os = s.part('ostinato', [('violins.spic', 0, 0), ('violas.spic', -1, -12)], mix=-6.5, pan=-0.28, send=-11, human=0.004)
    os.arp(Prog('Bm:4 | G:4 | Em:4 | F#7:4 |', 4, 16), 'b4', 'd6', [0, 0, 1, 1, 2, 2, 1, 1], .25, 80, accent=(0, 4))
    for t, v in ((a, 74), (a2, 80), (a3, 88)):
        os.arp(pr[t], 'a4', 'd6', [0, 0, 2, 1, 0, 0, 2, 1, 3, 2, 1, 2, 0, 1, 2, 1], .25, v, accent=(0, 8))
    os.arp(pr[k], 'a4', 'd6', [0, 0, 0, 1, 0, 0, 2, 0, 0, 1, 0, 0, 3, 2, 1, 2], .25, 88, accent=(0, 3, 6, 9, 12))
    os.arp(pr[c], 'b3', 'd5', [0, 1, 2, 1, 3, 1, 2, 1], .5, 66, accent=(0,))
    lo = s.part('gallop', [('cellos.spic', 0, 0), ('basses.spic', -4, -12)], mix=-7.5, pan=0.3, send=-12, human=0.004)
    lo.bass(Prog('Bm:4 | G:4 | Em:4 | F#7:4 |', 4, 16), 'e2', '1!:.5 1:.25 1:.25', 90)
    for t, v in ((a, 84), (a2, 88), (a3, 94), (k, 94)):
        lo.bass(pr[t], 'e2', '1!:.5 1:.25 1:.25 1:.5 5:.5 1!:.5 1:.25 1:.25 8:.5 5:.5', v)
    for t in (b, b2, end):
        lo.bass(pr[t], 'e2', '1!:.5 5:.5 8:.5 5:.5', 86)

    vi = s.part('violins', ['violins', ('violins', -4, 12)], mix=0.5, pan=-0.33, send=-9, legato=True, swell=2, eq=[('hs', 5000, 1.5)])
    vi.play(A, a, 96)
    vi.play(A2, a2, 92)
    vi.play(B, b, 98)
    vi.play(A2, a3, 108)
    vi.play(B, b2, 110)
    vi.play('b4:1 d5 g5:2 | a5:2 e5:1 c#5 | e5:1.5 c#5:.5 a4:1 e5 | d5:3 f#5:1 | g5:2 b5:1 e5 | a#5:2 f#5 | b5:2 f#5:1 d5 | e5:2 c#5 |', k, 100)
    vi.play('d5:2 g5 | e5:2 a5 | g5:2 b5 | b5:2 a#5 | b5:2 d5 | a5:2 e5 | g5:2 e5 | f#5:2 a#5 |', end, 104)

    vl = s.part('violin', ['violin'], mix=-1.5, pan=-0.05, send=-8, legato=True, swell=3)
    vl.play('''r:2 f#4:.5 b4 d5 f#5 | e5:1.5 d5:.5 c#5:1 d5 | b4:1 d5 g5:1.5 f#5:.5 | e5:1 c#5 a#4 c#5 | g4:.5 b4 e5 g5 g5:1.5 f#5:.5 | f#5:2 d5:1 b4 | g5:1.5 f#5:.5 e5:1 g5 | f#5:3 c#5:1 |''', c, 88)

    ho = s.part('horns', ['horn'], mix=-3, pan=-0.2, send=-7, legato=True, swell=3, unison=3, spread=6)
    ho.play('b3:4 | b3:2 d4 | e4:2 b3 | c#4:2 e4 |', 16, 92)
    ho.play('b3:2 d4 | c#4:4 | a3:2 d4 | e4:3 b3:1 | f#4:4 | d4:2 g4 | c#4:2 e4 | f#4:2 a#3 |', a, 72)
    ho.play('f#4:3 d4:1 | e4:2 c#4 | f#4:3 d4:1 | e4:4 | f#4:3 d4:1 | g4:4 | e4:2 f#4 | f#4:3 r:1 |', a2, 88)
    ho.play('f#4:4 | e4:4 | d4:2 f#4 | c#4:4 | d4:4 | f#4:2 d4 | e4:2 g4 | f#4:2 e4 |', b, 84)
    ho.play('b3:4 | f#3:2 b3 | d4:4 | c#4:4 | b3:4 | d4:2 b3 | b3:2 e4 | c#4:2 a#3 |', c, 72)
    ho.play('f#4:3 d4:1 | e4:2 c#4 | f#4:3 d4:1 | e4:4 | f#4:3 d4:1 | g4:4 | e4:2 f#4 | f#4:3 r:1 |', a3, 98)
    ho.play('f#4:4 | e4:4 | d4:2 f#4 | c#4:4 | d4:4 | f#4:2 d4 | e4:2 g4 | f#4:2 e4 |', b2, 102)
    ho.play('d4:3 b3:1 | c#4:3 e4:1 | e4:2 c#4 | f#4:3 d4:1 | g4:2 e4 | f#4:2 c#4 | f#4:3 d4:1 | e4:2 a4 |', k, 100)
    ho.play('d4:2 b3 | e4:2 c#4 | b3:2 e4 | f#4:4 | g4:2 d4 | e4:2 a4 | g4:2 e4 | f#4:2 e4 |', end, 98)

    tp = s.part('trumpet', ['trumpet'], mix=-3, pan=0.12, send=-9, legato=True, swell=2, short='trumpet.stac', unison=2, spread=5)
    tp.play("d5:.5'! d5' d5:3! | d5:.5'! d5' d5:3! | e5:.5'! e5' e5:3! | e5:.5'! e5' f#5:3! |", 16, 96)
    tp.play("r:4 | r:2.5 a4:.5' c#5' e5' | r:4 | r:2.5 e5:.5' e5' g5' | r:4 | r:2.5 b4:.5' d5' g5' | f#5:.5'! f#5' f#5' f#5' c#5:1! e5 | d5:2! r:2 |", a2, 90)
    tp.play("r:4 | r:2.5 a4:.5' c#5' e5' | r:4 | r:2.5 e5:.5' e5' g5' | r:4 | r:2.5 b4:.5' d5' g5' | f#5:.5'! f#5' f#5' f#5' c#5:1! e5 | d5:2! r:2 |", a3, 100)
    tp.play(B, b2, 100)
    tp.play("g5:.5'! g5' r:1 g5:2 | a5:.5'! a5' r:1 a5:2 | g5:.5'! g5' r:1 g5:2 | f#5:.5'! f#5' f#5:3! | g5:.5'! g5' r:1 g5:2 | a5:.5'! a5' r:1 a5:2 | g5:.5'! g5' r:1 b5:2 | a#5:2 f#5 |", end, 100)

    br = s.part('brass', ['trombone', ('tuba', -3, -12)], mix=-5.5, pan=0.16, send=-9, swell=2)
    br.play("b2:1.5! b2:.5 f#3:2 | g2:1.5! g2:.5 d3:2 | e3:1.5! e3:.5 b2:2 | f#2:1.5! f#2:.5 c#3:2 |", 16, 98)
    for t, v in ((a2, 86), (a3, 98)):
        br.bass(pr[t], 'f#2', "1'!:.5 r:1 1':.5 r:1 1:1", v)
    br.bass(pr[b2], 'f#2', '1:4', 94)
    br.bass(pr[k], 'f#2', "1'!:.75 1':.75 1:2.5", 98)
    br.bass(pr[end], 'f#2', '1:3 1:1', 94)

    va = s.part('strings', ['violas', ('cellos', -2, 0)], mix=-8, pan=0.2, send=-9, legato=True, swell=2)
    va.pad(pw[b], 'c#3', 'a4', 3, 80)
    va.pad(pw[b2], 'c#3', 'a4', 3, 96)
    va.pad(pw[a3], 'b2', 'g4', 3, 86)
    va.pad(pr[c], 'b2', 'g4', 3, 70)

    ch = s.part('choir', ['voice'], mix=-5.5, pan=0.0, send=-5, legato=True, swell=3, unison=6, spread=9, attack=0.06, human=0.012, eq=[('hp', 90)])
    ch.play('b2:4 | b2:4 | d3:4 | c#3:4 | b2:2 d3 | d3:2 b2 | e3:2 g3 | f#3:4 |', 0, 88)
    ch.play('f#3:4 | f#3:2 d3 | g3:4 | f#3:2 c#3 | g3:3 f#3:1 | f#3:2 b3 | g3:2 e3 | f#3:2 a#3 |', c, 98)
    ch.play('b2:4 | b2:4 | b2:4 | c#3:4 | b2:4 | b2:4 | c#3:4 | c#3:4 |', c, 84)
    ch.play('f#3:4 | e3:4 | f#3:4 | f#3:4 | g3:4 | a3:4 | g3:4 | f#3:2 a#3 |', b2, 98)
    ch.play('g3:4 | a3:4 | g3:4 | f#3:4 | b3:4 | a3:4 | g3:4 | a#3:4 |', end, 100)

    be = s.part('bells', 'bells', mix=-11, pan=-0.2, send=-5)
    for t, n in ((0, 'b3'), (8, 'b3'), (16, 'f#4'), (c, 'f#4'), (c + 8, 'g4'), (c + 16, 'g4'), (c + 24, 'g4'), (b2, 'a4'), (end, 'g4'), (end + 16, 'g4')):
        be.add(t, 4, n, 86)

    wd = s.part('winds', [('flute', 0, 0), ('piccolo', -5, 12)], mix=-7.5, pan=0.08, send=-9, legato=True)
    for t, v in ((a, 80), (a3, 92)):
        wd.play('r:4 | r:2 a4:.25 b4 c#5 d5 e5 f#5 g5 a5 | r:4 | r:2 e5:.25 f#5 g5 a5 b5 a5 g5 f#5 | r:4 | r:2 g5:.25 a5 b5 c#6 d6 c#6 b5 a5 | r:4 | f#5:.25 a#5 c#6 e6 c#6 a#5 f#5 a#5 c#6:2 |' if t == a else 'r:4 | r:2 a4:.25 b4 c#5 d5 e5 f#5 g5 a5 | r:4 | r:2 e5:.25 f#5 g5 a5 b5 a5 g5 f#5 | r:4 | r:2 g5:.25 a5 b5 c#6 d6 c#6 b5 a5 | r:4 | r:2 d5:.25 e5 f#5 g5 a5 b5 c#6 d6 |', t, v)
    return s
