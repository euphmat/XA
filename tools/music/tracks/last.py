"""樹心（樹心の古竜との最後の戦闘）。作品全体の主題を、短調から長調へ変えて示す曲。"""
from song import Prog, Song, amp
from tracks.drums import beat
from tracks.title import THEME2

A = '''d5:1.5 a5:.5 a#5:1 f5 | g5:1 a5:.5 g5 e5:2 | f5:1.5 a5:.5 d6:1 c6 | a#5:3 a5:1 | g5:1.5 a#5:.5 d6:1 e6 | f6:1.5 e6:.5 c6:1 a5 | a#5:1 d6 c#6:1.5 d6:.5 | e6:3 r:1 |'''
A2 = '''d5:1.5 a5:.5 a#5:1 f5 | g5:1 a5:.5 g5 e5:2 | f5:1.5 a5:.5 d6:1 e6 | f6:3 d6:1 | d6:1.5 a#5:.5 g6:1 f6 | e6:1.5 f6:.5 g6:1 e6 | f6:1 d6 a5 c#6 | d6:3 r:1 |'''
B = '''f#5:2 e5:1 d5 | c#5:3 a4:1 | b4:1 d5 g5:1.5 f#5:.5 | f#5:2 e5 | d5:1 f#5 b5:1.5 a5:.5 | g#5:3 e5:1 | f5:1 d5 e5 g5 | a5:2 g5:1 e5 |'''
CA = 'Dm:2 Bb:2 | Gm:2 C:2 | Dm/F:2 F/A:2 | Bb:4 | Gm:4 | F/A:4 | Gm:2 A7:2 | A7:4 |'
CA2 = 'Dm:2 Bb:2 | Gm:2 C:2 | Dm/F:2 C/E:2 | Bb:4 | Gm:4 | C7:4 | Dm/A:2 A7:2 | Dm:4 |'
CC = 'Bb:4 | C:4 | Am:4 | Dm:4 | Gm:4 | Bb/F:4 | Asus4:4 | A:4 |'
CM = 'D:2 Bm7:2 | Em7:2 A/C#:2 | D/F#:2 G:2 | Bm:2 G:2 | Em7:2 G:2 | A7sus4:2 A7:2 | D:2 Bm7:2 | Em7:1 A7:1 D:2 |'
CB = 'Bm:4 | F#m7:4 | G:4 | D/F#:2 A/C#:2 | Bm:4 | E/G#:4 | Bb:2 C:2 | A7sus4:2 A7:2 |'


def root(text):
    out = []
    for t in text.split():
        if t != '|':
            n, _, d = t.partition(':')
            n = n.split('/')[0].replace('m7', 'm').replace('7', '')
            t = f'{n}:{d}'
        out.append(t)
    return ' '.join(out)


def make():
    s = Song('last', '樹心', 152, intro=32, length=288, hall=2.6, lufs=-16.0, tone='drive')
    a, a2, c, m1, b, m2, d, e, end = 32, 64, 96, 128, 160, 192, 224, 256, 288
    s.tempo((0, 146), (30, 146), (32, 152), (124, 152), (127.5, 144), (128, 152), (220, 154), (223.5, 146), (224, 152), (256, 152), (288, 152), (320, 152))
    P = s.prog
    CI = 'Dm:4 | Bb/D:4 | Gm/D:4 | A7:4 | Dm:4 | Bb:4 | Gm:4 | A7:4 |'
    CD = 'Dm:4 | Dm/C:4 | Gm/Bb:4 | A7:4 | Dm:4 | Dm/C:4 | Bb:4 | A7:4 |'
    CE = 'Bb:4 | C:4 | Dm:4 | F/C:4 | Gm:4 | Dm/F:4 | Em7b5:4 | A7:4 |'
    CX = 'Bb:4 | C:4 | Gm:4 | A7:4 | Bb:4 | C:4 | Gm:2 A:2 | A7:4 |'
    TX = {0: CI, a: CA, a2: CA2, c: CC, m1: CM, b: CB, m2: CM, d: CD, e: CE, end: CX}
    pr = {t: P(x, t) for t, x in TX.items()}
    rt = {t: Prog(root(x).replace('Emb5', 'Gm'), 4, t) for t, x in TX.items()}
    s.melody = ('violins', 'horns')

    dr = s.part('drums', None, mix=-4, send=-15, comp=(-22, 2.2, 0.02, 0.12))
    K = ['X.....x.X.x.....', 'X.x...x.X.x...x.']
    beat(dr, 16, 4, ['X...x...x...x...'], snare='....x..x....x.xx', cym=None, vel=-4, fill='long')
    beat(dr, a, 8, K, fill='snare')
    beat(dr, a2, 8, K, vel=4, fill='tom')
    beat(dr, c, 8, ['X...............', 'X.........x.....'], snare='........X.......', cym='ride', ride='x...x...x...x...', vel=-6, fill='long')
    beat(dr, m1, 8, ['X.....x.X.......', 'X.....x.X...x...'], cym='ride', vel=4, fill='snare')
    beat(dr, b, 8, ['X.........x.....', 'X.....x...x.....'], snare='........X.......', cym='ride', vel=0, fill='long')
    beat(dr, m2, 8, ['X.....x.X.x.....', 'X.....x.X.x...x.'], cym='ride', vel=8, fill='tom')
    beat(dr, d, 8, 'X..x..x.X..x..x.', snare='....x.......x...', cym='hh', vel=0, fill='snare')
    beat(dr, e, 8, K, vel=6, fill='tom')
    beat(dr, end, 8, ['X...x...x...x...'], snare='....X..x....X.x.', cym='ride', vel=2, fill='long')

    pc = s.part('percussion', None, mix=-7.5, send=-7)
    for t in (0, 16, a, m1, m2, m2 + 16, e, end):
        pc.hit('clash', 'x', at=t, vel=-10).hit('bigdrum', 'X', at=t)
    for t in (a, a2, m1, b, m2, e, end):
        pc.hit('cymbal.swell2', 'x', at=t - 1.9, vel=-12)
    pc.hit('cymbal.swell', 'x', at=16 - 4.3, vel=-14).hit('gong', 'x', at=0, vel=-24).hit('gong', 'x', at=d, vel=-34)
    pc.hit('taiko', 'X.......X..x..x.', at=16, times=4, vel=-4).hit('taiko', 'X.......x.....x.', at=c, times=8, vel=-4)
    pc.hit('taiko', 'X..x..x.X..x..x.', at=d, times=8, vel=-6).hit('taiko.hi', '....o.......o.oo', at=d, times=8)
    pc.hit('bigdrum', 'x.......o.......', at=m2, times=8, vel=-6)

    ti = s.part('timpani', 'timpani', mix=-10.5, pan=0.08, send=-7)
    ti.play("d3:4! | r:2 a#2:1 a#2 | d3:4 | a2:.25 a2 a2 a2 a2 a2 a2 a2 a2 a2 a2 a2 a2 a2 a2 a2 | d3:1! d3:.5 d3 d3:1 a2 | a#2:1! a#2:.5 a#2 a#2:1 a#2 | g2:1! g2:.5 g2 g2:1 g2 | a2:.5! a2 a2 a2 a2 a2 a2 a2 |", 0, 88)
    ti.play("d3:2! a#2 | g2:2 c3 | f2:2 a2 | a#2:3 a#2:1 | g2:3 g2:1 | a2:3 a2:1 | g2:2 a2 | a2:.5! a2 a2 a2 a2 a2 a2 a2 |", a, 80)
    ti.play("d3:2! a#2 | g2:2 c3 | f2:2 e2 | a#2:3 a#2:1 | g2:3 g2:1 | c3:3 c3:1 | a2:2 a2 | d3:.5! d3 a2 a2 d3:1! r |", a2, 84)
    ti.play("a#2:4! | c3:4 | a2:4 | d3:3 d3:1 | g2:4 | f2:4 | a2:2 a2 | a2:.25 a2 a2 a2 a2 a2 a2 a2 a2 a2 a2 a2 a2 a2 a2 a2 |", c, 80)
    for t, v in ((m1, 82), (m2, 92)):
        ti.play("d3:2! b2 | e2:2 c#3 | f#2:2 g2 | b2:2 g2 | e2:2 g2 | a2:2 a2:1 a2 | d3:2 b2 | e2:1 a2 d3:1! d3 |", t, v)
    ti.play("r:4 | r:4 | g2:4 | f#2:2 c#3 | b2:3 b2:1 | g#2:3 g#2:1 | a#2:2 c3 | a2:.5! a2 a2 a2 a2 a2 a2 a2 |", b, 80)
    ti.play("a#2:3! a#2:1 | c3:3 c3:1 | d3:3 a2:1 | c3:3 c3:1 | g2:3 g2:1 | f2:3 f2:1 | e2:3 e2:1 | a2:.5! a2 a2 a2 a2 a2 a2 a2 |", e, 90)

    ba = s.part('bass', 'bass.pick', mix=-5, pan=0.0, width=0.3, send=-40, comp=(-24, 3, 0.01, 0.1), eq=[('pk', 80, 1.5, .9), ('pk', 800, 2, .8)])
    ba.bass(Prog('Dm:4 | Bb:4 | Gm:4 | A7:4 |', 4, 16), 'e1', "1!:.5 1:.5 1:.5 1:.5", 88)
    for t in (a, a2, e):
        ba.bass(pr[t], 'e1', "1!:.5 1:.5 8:.5 1:.5", 90)
    for t in (m1, m2):
        ba.bass(pr[t], 'e1', "1!:.5 1:.5 8:.5 5:.5", 92)
    ba.bass(pr[d], 'e1', "1!:.75 1:.75 1:.5 1!:.75 1:.75 8:.5", 92)
    ba.bass(pr[end], 'e1', "1!:1.5 1:.5 1:.5 5:.5 8:.5 1:.5", 90)
    ba.bass(pr[c], 'e1', '1:4', 80)
    ba.bass(pr[b], 'e1', '1:2', 80)

    gt = s.part('guitar', [('eguitar', 0, 0), ('eguitar', -2, 7)], mix=-11.5, pan=-0.45, send=-16, fx=amp(24))
    g2 = s.part('guitar2', [('eguitar', 0, 0), ('eguitar', -2, 7)], mix=-12, pan=0.45, send=-16, human=0.012, fx=amp(22, 1))
    for g, w in ((gt, 0), (g2, -4)):
        for t in (a2, e):
            g.bass(rt[t], 'e2', "1!:1 1':.5 1':.5", 94 + w)
        g.bass(rt[m2], 'e2', '1:4', 96 + w)
        g.bass(Prog('Dm:4 | Dm:4 | Gm:4 | A:4 | Dm:4 | Dm:4 | Bb:4 | A:4 |', 4, d), 'e2', "1'!:.75 1':.75 1':.5 1'!:.75 1':.75 1':.5", 100 + w)
        g.bass(rt[end], 'e2', '1!:2.5 1:1.5', 94 + w)

    os = s.part('ostinato', [('violins.spic', 0, 0), ('violas.spic', -1, -12)], mix=-7, pan=-0.28, send=-11, human=0.004)
    os.arp(Prog('Dm:4 | Bb:4 | Gm:4 | A7:4 |', 4, 16), 'a4', 'd6', [0, 0, 1, 1, 2, 2, 1, 1], .25, 82, accent=(0, 4))
    for t, v in ((a, 74), (a2, 80), (e, 86), (end, 84)):
        os.arp(pr[t], 'a4', 'd6', [0, 0, 2, 1, 0, 1, 2, 1], .25, v, accent=(0,))
    os.arp(pr[d], 'a4', 'e6', [0, 0, 0, 1, 0, 0, 2, 0, 0, 1, 0, 0, 3, 2, 1, 2], .25, 86, accent=(0, 3, 6, 9, 12))
    os.arp(pr[c], 'a3', 'e5', [0, 1, 2, 1, 3, 1, 2, 1], .5, 66, accent=(0,))
    lo = s.part('gallop', [('cellos.spic', 0, 0), ('basses.spic', -4, -12)], mix=-7.5, pan=0.3, send=-12, human=0.004)
    lo.bass(Prog('Dm:4 | Bb:4 | Gm:4 | A7:4 |', 4, 16), 'e2', '1!:.5 1:.25 1:.25', 92)
    for t, v in ((a, 86), (a2, 90), (e, 94), (d, 92)):
        lo.bass(pr[t], 'e2', '1!:.5 1:.25 1:.25 1:.5 5:.5', v)
    lo.bass(pr[end], 'e2', '1!:.5 5:.5 8:.5 5:.5', 90)

    vi = s.part('violins', ['violins'], mix=0.5, pan=-0.33, send=-8, legato=True, swell=2, eq=[('hs', 5000, 1.5)])
    v2 = s.part('violins2', ['violins'], mix=-3, pan=-0.12, send=-8, legato=True, swell=2)
    vi.play(A, a, 98)
    v2.play(A, a, 90, up=-12)
    vi.play(A2, a2, 104)
    v2.play(A2, a2, 96, up=-12)
    vi.play('d5:3 f5:1 | e5:3 g5:1 | c6:3 b5:1 | a5:4 | a#5:3 a5:1 | f5:2 d5:1 f5 | e5:4 | e5:2 a5:1 c#6 |', c, 88)
    vi.play(THEME2, m1, 104, up=12)
    v2.play(THEME2, m1, 96)
    vi.play(B, b, 94)
    v2.pad(pr[b], 'a3', 'c#5', 1, 72)
    vi.play(THEME2, m2, 114, up=12)
    v2.play(THEME2, m2, 106)
    vi.play('r:4 | r:4 | r:4 | r:2 a4:.25 b4 c#5 d5 e5 f5 g5 a5 | r:4 | r:4 | r:4 | r:2 a4:.25 b4 c#5 d5 e5 f5 g5 a5 |', d, 96)
    vi.play('''f5:3 d5:1 | g5:2 e5:1 c5 | f5:1.5 e5:.5 f5:1 a5 | c6:3 a5:1 | a#5:1.5 a5:.5 g5:1 d5 | a5:2 f5 | g5:1 a#5 d6 e6 | c#6:2 a5 |''', e, 108)
    v2.play('d5:3 a#4:1 | e5:2 c5:1 g4 | a4:1.5 a4:.5 d5:1 f5 | a5:3 f5:1 | d5:1.5 d5:.5 a#4:1 g4 | f5:2 d5 | d5:1 g5 a#5 a#5 | a5:2 e5 |', e, 98)
    vi.play('d6:2 a#5 | c6:2 g5 | a#5:2 d6 | c#6:2 a5 | f5:2 a#5 | e5:2 c6 | a#5:2 c#6 | e6:2 c#6:1 a5 |', end, 106)
    v2.play('f5:2 d5 | e5:2 e5 | g5:2 a#5 | a5:2 e5 | d5:2 f5 | c5:2 g5 | g5:2 e5 | g5:2 e5:1 c#5 |', end, 98)

    ho = s.part('horns', ['horn'], mix=-2, pan=-0.2, send=-6, legato=True, swell=3, unison=3, spread=6)
    ho.play('d3:1.5! a3:.5 d4:2 | f3:4 | d3:1.5! g3:.5 a#3:1 d4 | c#4:4 | d4:1.5! a3:.5 f3:1 a3 | a#3:2 d4 | d4:2 a#3 | c#4:2 e4 |', 0, 98)
    ho.play('a3:2 a#3 | a#3:2 c4 | a3:2 c4 | d4:3 f4:1 | d4:4 | c4:3 f4:1 | d4:2 c#4 | e4:2 c#4 |', a, 78)
    ho.play('a3:2 d4 | d4:2 e4 | f4:2 g4 | f4:4 | d4:3 g4:1 | e4:4 | f4:2 e4 | f4:3 r:1 |', a2, 90)
    ho.play('d3:2 f3 | e3:2 g3 | e3:2 a3 | a3:4 | a#3:2 d4 | d4:2 a#3 | d4:4 | c#4:4 |', c, 82)
    ho.play('f#3:2 d4 | e4:2 e4 | d4:2 d4 | f#4:2 d4 | g4:2 d4 | e4:2 g4 | f#4:2 d4 | e4:1 e4 f#4:2 |', m1, 92)
    ho.play('d4:4 | c#4:2 e4 | d4:4 | f#4:2 e4 | f#4:3 d4:1 | e4:4 | d4:2 e4 | d4:2 e4 |', b, 82)
    ho.play(THEME2, m2, 112)
    ho.play('a3:1.5! a3:.5 d4:2 | c4:1 d4 f4 d4 | d4:1.5! d4:.5 g4:2 | e4:4 | a3:1.5! d4:.5 f4:2 | f4:1 e4 d4 a3 | a#3:2 d4:1 f4 | e4:4 |', d, 102)
    ho.play('d4:3 f4:1 | e4:4 | d4:2 f4 | f4:4 | d4:3 a#3:1 | d4:2 f4 | g4:2 e4 | e4:2 g4 |', e, 98)
    ho.play('d4:2 f4 | e4:4 | d4:2 g4 | e4:4 | f4:2 d4 | g4:2 e4 | d4:2 e4 | g4:2 e4 |', end, 98)

    tp = s.part('trumpet', ['trumpet'], mix=-2.5, pan=0.12, send=-8, legato=True, swell=2, short='trumpet.stac', unison=2, spread=5)
    tp.play("d5:.5'! d5' d5:3! | d5:.5'! d5' f5:3! | d5:.5'! d5' g5:3! | e5:.5'! e5' a5:3! |", 16, 98)
    tp.play("r:4 | r:4 | r:4 | r:2.5 d5:.5' f5' d5' | r:4 | r:2.5 e5:.5' g5' e5' | a5:1! f5 e5:2 | d5:.5'! d5' d5' d5' f5:1! r |", a2, 92)
    tp.play("d5:2 b4 | b4:1.5 b4:.5 c#5:2 | d5:2 g5 | f#5:2 d5 | b4:2 d5 | e5:2 g5 | f#5:2 f#5 | b4:1 c#5 d5:2 |", m1, 88)
    tp.play("f#5:2 d5 | b4:2 a5 | a5:2 g5 | f#5:2 g5 | g5:2 b5 | a5:2 g5 | f#5:2 f#5 | g5:1 e5 f#5:2 |", m2, 104)
    tp.play("r:2 d5:.5'! d5' d5:1! | r:2 d5:.5'! d5' f5:1! | r:2 d5:.5'! d5' g5:1! | e5:.5'! e5' e5' e5' a5:2! | r:2 d5:.5'! d5' d5:1! | r:2 d5:.5'! d5' f5:1! | r:2 f5:.5'! f5' a#5:1! | a5:3! r:1 |", d, 100)
    tp.play("f5:.5'! f5' r:1 f5:2 | g5:.5'! g5' r:1 g5:2 | g5:.5'! g5' r:1 g5:2 | e5:.5'! e5' e5:3! | f5:.5'! f5' r:1 f5:2 | g5:.5'! g5' r:1 g5:2 | a#5:2 a5 | g5:2 e5 |", end, 100)

    br = s.part('brass', ['trombone', ('tuba', -2, -12)], mix=-4.5, pan=0.16, send=-8, swell=2)
    br.play('d3:4 | d3:4 | d3:4 | a2:4 | d3:1.5! d3:.5 a2:2 | a#2:1.5! a#2:.5 f3:2 | g2:1.5! g2:.5 d3:2 | a2:1.5! a2:.5 e3:2 |', 0, 98)
    for t, v in ((a2, 88), (e, 98)):
        br.bass(pr[t], 'f2', "1'!:.5 r:1 1:.5", v)
    br.bass(pr[c], 'f2', '1:4', 74)
    br.bass(pr[m1], 'f#2', '1:4', 84)
    br.bass(pr[m2], 'f#2', '1:4', 100)
    br.bass(pr[d], 'f2', "1'!:.75 1':.75 1:2.5", 102)
    br.bass(pr[end], 'f2', '1:3 1:1', 98)

    va = s.part('strings', ['violas', ('cellos', -1, -12)], mix=-7.5, pan=0.2, send=-8, legato=True, swell=2)
    for t, v in ((c, 78), (m1, 86), (b, 78), (m2, 98), (e, 92)):
        va.pad(rt[t], 'c#4', 'a4', 2, v)
    ce = s.part('cellos', ['cellos'], mix=-6, pan=0.34, send=-9, legato=True, swell=2)
    ce.pad(pr[m1], 'a2', 'd4', 2, 88)
    ce.pad(pr[m2], 'a2', 'd4', 2, 98)
    ce.play('b2:2 d3:1 f#3 | c#3:2 e3:1 a3 | g3:2 b3:1 d4 | a3:2 c#4 | b3:2 f#3:1 d3 | e3:2 g#3:1 b3 | a#3:2 c4 | d4:2 c#4 |', b, 84)

    ch = s.part('choir', ['voice'], mix=-4.5, pan=0.0, send=-5, legato=True, swell=3, unison=6, spread=9, attack=0.06, human=0.012, eq=[('hp', 90)])
    ch.play('d3:4 | f3:4 | g3:4 | e3:4 | f3:4 | f3:4 | g3:4 | g3:2 a3 |', 0, 94)
    ch.play('f3:2 a#3 | g3:2 c4 | e3:2 a3 | a3:2 f3 | g3:2 a#3 | f3:2 a#3 | a3:4 | a3:2 g3 |', c, 98)
    ch.play('a#2:4 | c3:4 | c3:4 | d3:4 | d3:4 | d3:4 | d3:4 | c#3:4 |', c, 86)
    ch.pad(rt[m2], 'd3', 'b3', 2, 98)
    ch.play('f3:4 | g3:4 | g3:4 | e3:4 | f3:4 | g3:4 | g3:2 a3 | a3:4 |', end, 98)

    og = s.part('organ', 'organ.loud', mix=-8.5, pan=0.0, send=-7)
    og.pad(Prog('Dm:4 | Bb:4 | Gm:4 | A7:4 | Dm:4 | Bb:4 | Gm:4 | A7:4 |', 4, 0), 'a3', 'g4', 3, 84)
    og.pad(rt[c], 'a3', 'g4', 3, 84)
    og.pad(rt[m2], 'b3', 'a4', 3, 88)
    og.pad(rt[end], 'a3', 'g4', 3, 86)
    be = s.part('bells', 'bells', mix=-10.5, pan=-0.2, send=-5)
    for t, n in ((0, 'd4'), (8, 'd4'), (16, 'd4'), (c, 'f4'), (c + 8, 'e4'), (c + 16, 'g4'), (c + 24, 'a4'), (m1, 'd4'), (m2, 'd4'), (m2 + 16, 'g4'), (end, 'f4'), (end + 16, 'f4')):
        be.add(t, 2, n, 88)
    ha = s.part('harp', 'harp', mix=-10, pan=0.4, send=-8)
    ha.arp(pr[c], 'c3', 'e6', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 8, 7, 6, 5, 4, 3], .25, 76, accent=(0,))
    ha.arp(pr[b], 'b2', 'e6', [0, 1, 2, 3, 4, 5, 6, 7], .25, 76, accent=(0,))
    wd = s.part('winds', [('flute', 0, 0), ('piccolo', -5, 12)], mix=-7, pan=0.08, send=-8, legato=True)
    wd.play('r:4 | r:2 c5:.25 d5 e5 f5 g5 a5 a#5 c6 | r:4 | r:2 a#5:.25 a5 g5 f5 d5 f5 a#5 d6 | r:4 | r:2 a5:.25 a#5 c6 d6 e6 d6 c6 a#5 | r:4 | r:2 a5:.25 b5 c#6 d6 e6 d6 c#6 a5 |', a, 82)
    for t, v in ((m1, 84), (m2, 96)):
        wd.play('r:4 | r:2 c#5:.25 d5 e5 f#5 g5 a5 b5 c#6 | r:4 | r:2 g5:.25 a5 b5 c#6 d6 b5 g5 d5 | r:4 | r:2 a5:.25 b5 c#6 d6 e6 d6 c#6 a5 | r:4 | r:2 d5:.25 f#5 a5 d6 f#6:1 |', t, v)
    wd.play('r:4 | r:2 a5:1 c#6 | d6:3 b5:1 | a5:2 c#6 | b5:4 | b5:2 e6 | f6:1 d6 e6 g6 | r:4 |', b, 78)
    return s
