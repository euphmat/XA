"""戦闘の曲で共通に使用する、ドラムセットの型。"""

FILL = {
    'snare': dict(snare='....X...xoxxoxXX', kick='X.......X.......', hh='x...x...........'),
    'tom': dict(snare='....X...xx......', kick='X.......x...x...', hh='x...x...........', **{'tom.hi': '..........xxx...', 'tom.lo': '.............xXX'}),
    'long': dict(snare='X.xxo.xxo...X...', kick='X..x..x...X...X.', **{'tom.hi': '........xxo.....', 'tom.lo': '..........xx.xXX'}),
    'stop': dict(snare='X...............', kick='X...............', **{'crash': 'x...............'}),
    'half': dict(snare='........X.......', kick='X.....x.....x...', hh='x.o.x.o.x.o.x.o.'),
}


def beat(p, at, bars, kick='X...x...x.x.....', snare='....X.......X...', cym='hh', ride='x.o.x.o.x.o.x.o.', vel=0, fill=None, crash=True, every=4):
    """16分音符を1文字とする型を、小節の数だけ繰り返す。最後の小節は fill に置き換える。kick と ride は、一覧を渡すと小節ごとに切り替わる。"""
    ks, sn, rd = ([v] if isinstance(v, str) else v for v in (kick, snare, ride))
    for i in range(bars):
        t = at + i * 4
        if crash and i % (every * 2) == 0:
            p.hit('crash', 'x', at=t, vel=vel - (0 if i == 0 else 16))
        if fill and i == bars - 1:
            for k, v in FILL[fill].items():
                p.hit(k, v, at=t, vel=vel, choke='hh' if k == 'hh' else None)
            continue
        if ks[0]:
            p.hit('kick', ks[i % len(ks)], at=t, vel=vel)
        if sn[0]:
            p.hit('snare', sn[i % len(sn)], at=t, vel=vel)
        if cym:
            p.hit(cym, rd[i % len(rd)], at=t, vel=vel - 14, choke='hh' if cym[:2] == 'hh' else None)
            if cym == 'hh' and i % every == every - 1:
                p.hit('hh.open', '..............x.', at=t, vel=vel - 22, choke='hh')
    return p
