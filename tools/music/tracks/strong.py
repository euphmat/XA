"""根を震わすもの（強敵との戦闘）。低い金管と大太鼓による、重い曲。"""
from song import Song, amp
from tracks.drums import beat

A = '''g3:1.5 a#3:.5 d4:1 c#4 | d4:3 a#3:1 | d#4:1.5 d4:.5 a#3:1 g3 | d4:4 | c4:1.5 d4:.5 d#4:1 g4 | f#4:1 g4 d4 a#3 | c4:1.5 a#3:.5 g#3:1 d#4 | d4:2 f#4 |'''
B = '''f5:1.5 d5:.5 a#4:1 d5 | c5:2 a4:1 f4 | g4:1.5 a4:.5 a#4:1 d5 | a4:2 f#4:1 a4 | a#4:1.5 c5:.5 d#5:1 g5 | f5:2 d5:1 a#4 | d#5:1 d5 c5 g4 | a4:2 d5:1 f#5 |'''
CA = 'Gm:4 | Gm:4 | Eb/G:4 | Gm:4 | Cm/G:4 | Gm:4 | Ab:4 | D7:4 |'
CB = 'Bb:4 | F/A:4 | Gm:4 | D/F#:4 | Eb:4 | Bb/D:4 | Cm7:4 | D7:4 |'
CC = 'Gm:4 | Gm/F:4 | Eb:4 | D:4 | Gm:4 | Gm/F:4 | Eb:4 | D7:4 |'


def make():
    s = Song('strong', '根を震わすもの', 134, intro=16, length=208, hall=2.0, lufs=-16.5, tone='drive')
    a, a2, b, c, a3, b2, end = 16, 48, 80, 112, 144, 176, 208
    P = s.prog
    pr = {t: P(x, t) for t, x in {0: 'Gm:4 | Gm:4 | Ab/G:4 | D7:4 |', a: CA, a2: CA, b: CB, c: CC, a3: CA, b2: CB, end: 'Gm:4 | Ab:4 | Cm:4 | D7:4 |'}.items()}
    s.melody = ('horns', 'violins')

    pc = s.part('drums', None, mix=-3, send=-12, comp=(-22, 2.0, 0.02, 0.15))
    T1, T2 = 'X..x..x.X...x.x.', 'X..x..x.X.x.xxxx'
    for t, n, v in ((0, 4, 0), (a, 8, -4), (a2, 8, 0), (a3, 8, 4), (end, 4, 4)):
        for i in range(n):
            pc.hit('taiko', T2 if i % 4 == 3 else T1, at=t + i * 4, vel=v - 6)
            pc.hit('taiko.hi', '....o..o....o..o' if i % 2 else '....o.......o...', at=t + i * 4, vel=v)
    for t in (0, a, a2, b, c, a3, b2, end):
        pc.hit('bigdrum', 'X', at=t).hit('crash', 'x', at=t)
    for t in (a2, b, a3, b2, end):
        pc.hit('clash', 'x', at=t, vel=-12)
    for t in (a, b, c, a3, b2):
        pc.hit('cymbal.swell2', 'x', at=t - 1.68, vel=-14)
    pc.hit('cymbal.swell', 'x', at=a2 - 3.95, vel=-16).hit('gong', 'x', at=c, vel=-30).hit('gong', 'x', at=0, vel=-40)
    H = ['X.....x...x.....', 'X.....x...x...x.']
    beat(pc, a2, 8, H, snare='........X.......', vel=-4, fill='tom', crash=False)
    beat(pc, b, 8, ['X.....x.X.....x.', 'X.....x.X...x.x.'], cym='ride', vel=-2, fill='snare', crash=False)
    beat(pc, a3, 8, H, snare='........X.....x.', vel=0, fill='tom', crash=False)
    beat(pc, b2, 8, ['X.....x.X.....x.', 'X.....x.X...x.x.'], cym='ride', vel=2, fill='long', crash=False)
    pc.hit('taiko', 'X.......x.......', at=c, times=6, vel=-4).hit('ropesnare', '........----oooo--------ooooxxxx', at=c + 24, vel=-6).hit('taiko', 'X...x...X.x.xxxx', at=c + 28)

    ti = s.part('timpani', 'timpani', mix=-10, pan=0.08, send=-8)
    for t in (0, end):
        ti.play("g2:1! g2:.5 g2 d3:1 g2 | g#2:1! g#2:.5 g#2 g#2:1 g#2 | c3:1! c3:.5 c3 c3:1 c3 | d3:.5! d3 d3 d3 d3 d3 d3 d3 |", t, 88) if t else ti.play("g2:1! g2:.5 g2 d3:1 g2 | g2:1! g2:.5 g2 d3:1 g2 | g2:1! g2:.5 g2 g2:1 g2 | d3:.5! d3 d3 d3 d3 d3 d3 d3 |", t, 88)
    for t in (a, a2, a3):
        ti.play("g2:3! d3:1 | g2:3 d3:1 | g2:3 g2:1 | g2:2 d3 | c3:3 c3:1 | g2:3 g2:1 | g#2:3 g#2:1 | d3:.5! d3 d3 d3 d3 d3 d3 d3 |", t, 82)
    for t in (b, b2):
        ti.play("a#2:3! f2:1 | a2:3 a2:1 | g2:3 g2:1 | f#2:3 f#2:1 | d#3:3 d#3:1 | d3:3 d3:1 | c3:3 c3:1 | d3:.5! d3 d3 d3 d3 d3 d3 d3 |", t, 84)

    ba = s.part('bass', 'bass.pick', mix=-5.5, pan=0.0, width=0.3, send=-40, comp=(-24, 3, 0.01, 0.1), eq=[('pk', 800, 2, .8)])
    for t in (0, a, a2, a3, end):
        ba.bass(pr[t], 'e1', "1!:.75 1:.75 1:.5 1!:.5 1:.5 5:.5 1:.5", 92)
    for t in (b, b2):
        ba.bass(pr[t], 'e1', "1!:1.5 1:.5 1:.5 5:.5 8:.5 5:.5", 88)
    ba.bass(pr[c], 'e1', '1:4', 82)

    lo = s.part('ostinato', [('cellos.spic', 0, 0), ('basses.spic', -3, -12), ('violas.spic', -3, 0)], mix=-5, pan=0.25, send=-11, human=0.004)
    for t, v in ((0, 96), (a, 88), (a2, 90), (a3, 98), (end, 98)):
        lo.bass(pr[t], 'g2', '1!:.5 1:.25 1:.25 1!:.5 3:.5 1!:.5 1:.25 1:.25 5:.5 3:.5', v)
    lo.bass(pr[c], 'g2', '1!:.25 1:.25 1:.25 1:.25 3!:.25 1:.25 1:.25 1:.25 5!:.25 1:.25 1:.25 1:.25 3!:.25 1:.25 5:.25 1:.25', 82)
    lo.bass(pr[b], 'g2', '1!:.5 5:.5 8:.5 5:.5', 80)
    lo.bass(pr[b2], 'g2', '1!:.5 5:.5 8:.5 5:.5', 92)

    gt = s.part('guitar', [('eguitar', 0, 0), ('eguitar', -2, 7)], mix=-11, pan=-0.4, send=-16, fx=amp(25))
    from song import Prog
    PW = 'Gm:4 | Gm:4 | Eb:4 | Gm:4 | Cm:4 | Gm:4 | Ab:4 | D:4 |'
    for t in (a2, a3):
        gt.bass(Prog(PW, 4, t), 'e2', "1'!:.75 1':.75 1':.5 1:1 1':.5 1':.5", 100)
    gt.bass(Prog('Bb:4 | F:4 | Gm:4 | D:4 | Eb:4 | Bb:4 | Cm:4 | D:4 |', 4, b2), 'e2', '1:4', 98)
    gt.bass(Prog('Gm:4 | Ab:4 | Cm:4 | D:4 |', 4, end), 'e2', "1'!:.75 1':.75 1':.5 1:2", 100)

    ho = s.part('horns', ['horn', ('trombone', -2, 0)], mix=-0.5, pan=-0.15, send=-8, legato=True, swell=3, unison=2, spread=6)
    ho.play('r:4 | r:2 g3:1 a#3 | c4:2 d#4 | d4:4 |', 0, 92)
    ho.play(A, a, 96)
    ho.play(A, a2, 92)
    ho.play('d4:2 f4 | f4:3 c4:1 | d4:4 | d4:2 a3 | d#4:4 | d4:2 f4 | g4:2 d#4 | f#4:4 |', b, 82)
    ho.play('r:4 | r:4 | r:2 g3:1 a#3 | a3:4 | r:4 | r:2 d4:1 c4 | a#3:4 | a3:2 c4 |', c, 78)
    ho.play(A, a3, 106)
    ho.play('d4:2 f4 | f4:3 c4:1 | d4:4 | d4:2 a3 | d#4:4 | d4:2 f4 | g4:2 d#4 | f#4:4 |', b2, 100)
    ho.play('g3:2 a#3 | g#3:2 c4 | c4:2 d#4 | d4:2 f#4 |', end, 98)

    br = s.part('brass', ['trombone', ('tuba', -2, -12)], mix=-3.5, pan=0.18, send=-9, swell=2)
    for t, v in ((0, 100), (a2, 88), (a3, 98), (end, 102)):
        br.bass(pr[t], 'f2', "1'!:.75 1':.75 1:2.5", v)
    br.bass(pr[b], 'f2', '1:4', 78)
    br.bass(pr[b2], 'f2', '1:3 5:1', 96)
    br.bass(pr[c], 'f2', '1:4', 74)

    tp = s.part('trumpet', ['trumpet'], mix=-2.5, pan=0.1, send=-9, legato=True, swell=2, short='trumpet.stac', unison=2)
    tp.play("d5:.5'! d5' r:3 | d5:.5'! d5' r:3 | d#5:.5'! d#5' r:3 | f#4:.5' f#4' a4' a4' c5' c5' d5' f#5'! |", 0, 98)
    tp.play("r:4 | r:2 d5:.5' d5' d5:1! | r:4 | r:2 d5:.5' d5' a#4:1! | r:4 | r:2 d5:.5' d5' g5:1! | r:4 | f#5:.5' f#5' f#5' f#5' a5:2! |", a2, 92)
    tp.play("r:4 | r:2 d5:.5' d5' d5:1! | r:4 | r:2 d5:.5' d5' a#4:1! | r:4 | r:2 d5:.5' d5' g5:1! | r:4 | f#5:.5' f#5' f#5' f#5' a5:2! |", a3, 100)
    tp.play(B, b2, 100)
    tp.play("d5:.5'! d5' r:3 | d#5:.5'! d#5' r:3 | d#5:.5'! d#5' r:1 g5:2 | f#5:3 r:1 |", end, 100)

    vi = s.part('violins', ['violins', ('violins', -4, 12)], mix=-0.5, pan=-0.33, send=-9, legato=True, swell=2, eq=[('hs', 5000, 1.5)])
    vi.play('r:4 | r:4 | r:4 | r:2 d5:.25 c5 a#4 a4 g4 a4 a#4 c5 |', a, 88)
    vi.play(A, a2, 94, up=12)
    vi.play(B, b, 96)
    vi.play('d5:4 | d5:3 c5:1 | a#4:4 | a4:4 | g5:4 | g5:2 f5 | d#5:2 g5 | f#5:4 |', c, 82)
    vi.play(A, a3, 106, up=12)
    vi.play(B, b2, 108)
    vi.play('g5:2 d5 | g#5:2 d#5 | g5:2 c5 | a5:2 f#5:1 d5 |', end, 100)

    tr = s.part('tremolo', [('violins.trem', 0, 0), ('violas.trem', 0, 0)], mix=-9, pan=-0.05, send=-9, swell=3)
    for t, v in ((0, 90), (a, 72), (end, 90)):
        tr.pad(pr[t], 'g3', 'g4', 3, v)
    va = s.part('strings', ['violas', ('cellos', -2, 0)], mix=-8, pan=0.2, send=-9, legato=True, swell=2)
    va.pad(pr[b], 'c3', 'a#4', 3, 80)
    va.pad(pr[b2], 'c3', 'a#4', 3, 94)

    ch = s.part('choir', ['voice'], mix=-6, pan=0.0, send=-5, legato=True, swell=3, unison=5, spread=9, attack=0.06, human=0.012, eq=[('hp', 90)])
    ch.play('g3:4 | g3:3 f3:1 | d#3:4 | f#3:4 | g3:2 a#3 | a#3:2 a3 | g3:4 | f#3:2 a3 |', c, 94)
    ch.play('a#3:4 | a3:4 | g3:4 | f#3:4 | g3:4 | a#3:4 | g3:4 | a3:4 |', b2, 96)
    ch.play('g3:4 | g#3:4 | g3:4 | a3:4 |', end, 94)
    be = s.part('bells', 'bells', mix=-12, pan=-0.2, send=-5)
    for i, n in enumerate(('g4', 'f4', 'g4', 'f#4', 'g4', 'f4', 'g4', 'f#4')):
        be.add(c + i * 4, 4, n, 78)

    wd = s.part('winds', [('flute', 0, 0), ('piccolo', -5, 12)], mix=-8, pan=0.08, send=-9, legato=True)
    for t, v in ((b, 80), (b2, 92)):
        wd.play('r:4 | r:2 f5:.25 g5 a5 a#5 c6 a#5 a5 g5 | r:4 | r:2 f#5:.25 g5 a5 a#5 c6 a#5 a5 g5 | r:4 | r:2 a#5:.25 a5 g5 f5 d5 f5 a#5 d6 | r:4 | r:2 d5:.25 e5 f#5 g5 a5 a#5 c6 d6 |', t, v)
    return s
