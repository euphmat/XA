# 5つの領域の戦闘背景。例: python scenes.py -- a1 出力先.exr 倍率(%) サンプル数
# a1〜a5 が通常、b1〜b5 が階層の主。倍率50で 640×600、確認は 25 程度で足りる
import sys, time
A = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
from stage import *
bpy.ops.wm.read_factory_settings(use_empty=True); standard(); material('pave', 'rough', bump=.5, moss=.24); material('polish', 'rough', .30, bump=.12); PV = ('block', 'pave')
GR = ['#1f5230', '#2f7038', '#4f9440', '#8cc050']; LF = ['#12352c', '#1f5a38', '#3a8a44', '#74b850', '#b4dc6c']; ST = ['#8f9a92', '#a8ae9e', '#7c8a8a', '#b4aa90', '#98a49a']

def forest(cols=('#54402f', '#a07850'), lf=LF, side=True, gap=5.5):
    """左右に続く大樹と、頭上の樹冠"""
    m = Mesh('trees')
    for i, y in enumerate((27, 33, 40, 48, 57, 68, 82, 98)):
        for s in (-1, 1):
            for k in range(3 if y > 45 else 2): x = s * (gap + y * .11 + k * (5.5 + y * .06) + R.uniform(-1, 1)); trunk(m, x, y + R.uniform(-2.5, 2.5), R.uniform(.85, 1.5) * (1.15 if k else 1), 34, s * R.uniform(-1, 1.5), cols, seed=i * 9 + k)
    if side: trunk(m, -8.6, 15.4, 1.35, 22, -.6, cols, roots=8, seed=71); trunk(m, 8.9, 14.4, 1.2, 22, .8, cols, roots=8, seed=72)
    for s in (-1, 1): branch(m, [(s * 8.8, 16, 9), (s * 6.4, 17, 11.4), (s * 3, 18, 12), (s * .6, 18.6, 11.2)], .55, .14, cols); branch(m, [(s * 10, 30, 13), (s * 6, 30, 17), (s * 1, 30, 18.4)], .8, .2, cols)
    m.build(); m = Mesh('canopy'); sp = []
    for y, z, n in ((17, 13.4, 9), (25, 17.4, 11), (34, 21.5, 11), (46, 27, 11), (60, 33, 10)): sp += [(x + R.uniform(-.8, .8), y + R.uniform(-1.5, 1.5), z + R.uniform(-1, 1) + abs(x) * -.10 - (1.6 if abs(x) > y * .42 else 0), R.uniform(1.7, 2.6) * (1 + y * .012)) for x in np.linspace(-y * .62, y * .62, n)]
    canopy(m, sp, lf, .27, 74); m.build()
    m = Mesh('far') # 奥の木立
    for y in (76, 92, 112, 128): [trunk(m, x + R.uniform(-2, 2), y + R.uniform(-3, 3), R.uniform(1.2, 2.4), 70, R.uniform(-2, 2), cols, roots=3, seed=int(y + x)) for x in np.arange(-34, 35, 11) + (y % 5)]
    m.build()

def a1():
    """翠の回廊：苔むした石畳と、木洩れ日の差す大樹の回廊"""
    ground('#1f4a2c', '#4f8a3c', '#4f5a42'); cobbles(ST, miss=.12, mats=PV); forest(); grass(7000, GR)
    m = Mesh('ruins'); column(m, -5.2, 34, .8, 8.6, broken=True); column(m, 5.6, 33, .8, 6.2, broken=True); arch(m, .6, 52, 3.2, 7, .9, 1.1, trim='#8c988c', miss=(3,)); rubble(m, -5, 31, 9, .5, ST); rubble(m, 6, 30, 9, .5, ST); vines(m, -5.2, 33, 8.6, 5, 9, LF, 1.); vines(m, 0, 51, 11, 4, 14, LF, 4); vines(m, 0, 24, 15, 5, 16, LF, 11); m.build()
    m = Mesh('plants'); [fern(m, x, y, s, LF[1:]) for x, y, s in ((-7, 19, 1.3), (-9.6, 21, 1.6), (7.6, 18.6, 1.3), (10, 22, 1.6), (-6.4, 26, 1.4), (7, 27, 1.5), (-5.6, 11.6, 1.), (6, 11.2, 1.), (-10.6, 27, 1.8), (11, 28, 1.8), (-5, 38, 1.5), (6, 40, 1.6))]; [shroom(m, x, y, s, '#8affd0', True) for x, y, s in ((-7.3, 16.6, .8), (-6.8, 16.2, .5), (7.7, 16, .75), (7.2, 15.6, .45), (-7.6, 27.6, .9), (8, 29, .9))]; flowers(m, 16, ['#ffb4d0', '#fff0b0', '#d8f0ff']); m.build()
    return dict(sun=[(4.2, '#ffe6a0', (.28, -.62, -.74), .03), (1.1, '#c8ffd0', (-.2, .5, -.8), .3)], fill=(.7, '#6fb8c8', (-.7, .5, -.4)), sky=('#7cc4b0', '#4a7a5c', .55))

def litter(n, cols, z=height, size=.17, y0=7, y1=46, x1=30, mat='leaf', lift=.03):
    """地面に積もる落ち葉"""
    m = Mesh('litter'); y = y0 + (y1 - y0) * R.rand(n) ** 1.4; x = R.uniform(-1, 1, n) * np.minimum(x1, 2 + y * .7); h = z(x, y) + lift + R.rand(n) * .08; pal = np.array([rgb(c) for c in cols])
    for X, Y, Z, c in zip(x, y, h, pal[R.randint(len(cols), size=n)]): a = R.uniform(0, 6.28); s = size * R.uniform(.6, 1.4) * (1 + max(0, Y - 22) * .02); u = np.array([math.cos(a), math.sin(a), R.uniform(-.3, .5)]) * s; v = np.array([-math.sin(a), math.cos(a), R.uniform(-.3, .5)]) * s * .6; p = np.array([X, Y, Z]); m.add([p - u, p - v, p + u, p + v], [(0, 1, 2, 3)], mat, C(c * R.uniform(.85, 1.15)), nrm=[(0, -.35, .93)] * 4)
    m.build()

# ---- 霧雨の水郷 ----
AQ = ['#0f3a40', '#1a5e5c', '#2f8a7c', '#66bc98', '#aee4bc']
def wet(x, y): x, y = np.asarray(x, float), np.asarray(y, float); d = np.abs(x - PATH(y)); s = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1)); isl = np.clip(n2(x, y, .16, 21) - .56, 0, 1) * 7 * s((d - 6) / 4) * s((y - 17) / 8); return .22 * s((4.0 - d) / 1.1) - .75 + .75 * s((4.4 - d) / 1.4) + isl + np.clip(np.abs(x) - 16 - y * .22, 0, 9) * .3 + .1 * (n2(x, y, .5, 3) - .5)
def pads(n, x1=16, y0=8, y1=44):
    """蓮の葉と花"""
    m = Mesh('pads')
    for _ in range(n):
        y = R.uniform(y0, y1); x = R.uniform(-1, 1) * min(x1, 2 + y * .62)
        if float(wet(x, y)) > -.12: continue
        r = R.uniform(.28, .75); a = R.uniform(0, 6.28); A = np.linspace(a + .25, a + 6.03, 14); V = [(x, y, .03)] + [(x + math.cos(t) * r, y + math.sin(t) * r, .05 + .05 * math.sin(t * 3)) for t in A]; m.add(V, [(0, i, i + 1) for i in range(1, 14)], 'leaf', C(AQ[2 + R.randint(3)], .1), nrm=[(0, -.2, .98)] * 15)
        if R.rand() < .28:
            for k in range(9): t = k / 9 * 6.28; e = .5 if k % 2 else .9; q = np.array([math.cos(t) * .5, math.sin(t) * .5, e]) * r * .62; w = np.array([-math.sin(t), math.cos(t), 0]) * r * .17; p = np.array([x, y, .08]); m.add([p, p + q * .6 - w, p + q, p + q * .6 + w], [(0, 1, 2, 3)], 'petal', C('#ffd0e4' if k % 2 else '#fff0f4'), nrm=[(0, -.5, .85)] * 4)
    m.build()
def falls(m, x, y, z0, z1, w, col='#dff8ff'):
    for i in range(int(w * 5)): X = x + (i / 5 - w / 2) + R.uniform(-.1, .1); m.tube([(X, y - R.uniform(0, .5), z1 + R.uniform(-.2, .2)), (X + R.uniform(-.1, .1), y - 1.2 - R.uniform(0, .6), (z0 + z1) / 2), (X + R.uniform(-.2, .2), y - 1.6 - R.uniform(0, 1), z0)], [R.uniform(.10, .3)] * 3, 'foam', C(col if R.rand() < .6 else '#8ad0dc', .05), 5, 3)
    [m.ball(x + R.uniform(-.7, .7) * w, y - 2 + R.uniform(-1, .6), z0 + R.uniform(-.1, .7), R.uniform(.3, .8), 'foam', C('#e8fbff'), 8, .7) for _ in range(int(w * 5))]
def willow(m, x, y, r, h, cols=('#3c4a44', '#7c8c74'), lf=AQ):
    trunk(m, x, y, r, h, R.uniform(-1, 1), cols, seed=int(abs(x) * 9), roots=7); k = 1 + y * .02
    for i in range(7): a = i / 7 * 6.28; e = (x + math.cos(a) * h * .45, y + math.sin(a) * h * .30, h * R.uniform(.92, 1.12)); branch(m, [(x, y, h * .75), (x + math.cos(a) * h * .22, y + math.sin(a) * h * .16, h * 1.02), e], r * .4, r * .1, cols); m.leaves(e, (h * .20, h * .16, h * .12), int(260 * k), .24, lf, droop=h * .12); vines(m, e[0], e[1], e[2], h * .52, 9, lf[1:], h * .2)
def reeds(n, z=wet, cols=('#1f5a4c', '#3f8a68', '#8cc890')): grass(n, list(cols), skip=lambda x, y: not (-.3 < float(z(x, y)) < .3) or abs(x - float(PATH(y))) < 3.6, h=(.4, 1.1), z=z, x1=24)

def a2():
    """霧雨の水郷：浅い水辺を渡る石畳と、沈んだ遺跡"""
    ground('#1c4a48', '#3f8468', '#4a5c58', 3, h=wet); cobbles(['#7c9498', '#94aaa8', '#6a8288', '#a4b8b0'], 3.0, miss=.06, h=wet, mats=PV); water('#1c6a78'); m = Mesh('trees')
    for x, y, r, h in ((-10.5, 21, 1.1, 14), (11, 22, 1., 13), (-14, 31, 1.2, 16), (15, 33, 1.3, 17), (-11, 44, 1.2, 17), (13, 47, 1.3, 18), (-22, 52, 1.6, 22), (24, 56, 1.6, 23), (-14, 66, 1.6, 24), (16, 72, 1.7, 26)): willow(m, x, y, r, h)
    m.build(); m = Mesh('canopy'); canopy(m, [(x, y, z - abs(x) * .12, r) for y, z, r in ((16, 13, 2.1), (22, 16.6, 2.4)) for x in np.linspace(-y * .62, y * .62, 10)], AQ, .27, 74); vines(m, 0, 17, 12, 4, 22, AQ[1:], 9); m.build(); m = Mesh('ruins'); S = '#9ab0ac'
    for x, y, h, b in ((-6, 27, 6.4, True), (6.4, 25.6, 4, True), (-7, 39, 8, False), (7.4, 39, 8, False), (-8, 53, 8.4, False), (8.6, 53, 6, True)): column(m, x, y, .75, h, S, z=-.4, broken=b)
    m.box(-8.2, 8.4, 38.4, 39.6, 9, 10.2, 'mstone', C(S)); arch(m, 0, 60, 4, 6, 1, 1.4, S, z=-.3); vines(m, 0, 38.2, 9.2, 5, 18, AQ[1:], 7); rubble(m, 7, 23.6, 6, .5, ['#8aa09c', '#a4b8b0'], 1.2); falls(m, -23, 84, 0, 26, 7); falls(m, 26, 90, 0, 30, 6); m.build(); pads(210); reeds(9000)
    m = Mesh('plants'); [fern(m, x, y, s, AQ[1:], z=float(wet(x, y))) for x, y, s in ((-4.5, 14, .8), (4.8, 17, .9), (-4.6, 24, 1), (4.7, 30, 1.1))]; [shroom(m, x, y, s, '#6ff0ff', True, z=float(wet(x, y))) for x, y, s in ((-4.2, 18.4, .6), (4.3, 13, .55), (4.4, 24, .7))]; m.build()
    return dict(sun=[(2.6, '#d8fff4', (.15, -.35, -.9), .08), (1.6, '#a8e8ff', (-.1, .6, -.6), .3)], fill=(.9, '#6fa8e0', (.7, .5, -.4)), sky=('#a8dce0', '#5c9ca4', .8))

# ---- 朽葉の根窟 ----
FA = ['#6a2418', '#a83c1c', '#d8682a', '#f09c3c', '#ffcc68']; RB = ('#4a2c26', '#a06c44')
def cave(x, y): x, y = np.asarray(x, float), np.asarray(y, float); return .25 * (n2(x, y, .4, 3) - .5) + np.clip(np.abs(x - PATH(y)) - 7 - y * .05, 0, 30) ** 1.5 * .16
def cavern(c0, c1, r=12.5, y1=84, open_=.25):
    """岩肌の洞窟"""
    m = Mesh('cave'); A = np.linspace(-.08 * math.pi, 1.08 * math.pi, 110); Y = np.linspace(9, y1, 90); a, y = np.meshgrid(A, Y); q = r * (1 + y * .012) * (1 + .30 * (noise3(np.stack([np.cos(a) * 3, np.sin(a) * 3, y * .13], -1), 5) - .5) + .10 * (noise3(np.stack([np.cos(a) * 9, np.sin(a) * 9, y * .5], -1), 6) - .5)); V = np.stack([PATH(y) + np.cos(a) * q * 1.12, y, np.sin(a) * q * 1.18 - .5], -1).reshape(-1, 3); w = len(A); F = [(j * w + i, j * w + w + i, j * w + w + i + 1, j * w + i + 1) for j in range(len(Y) - 1) for i in range(w - 1)]; ctr = np.array([V[f[0]] for f in F]); t = np.clip(noise3(ctr * .35, 8) * 1.5 - .25, 0, 1)[:, None]; m.add(V, F, 'block', np.array(rgb(c0)) * (1 - t) + np.array(rgb(c1)) * t); m.build()
def rootarch(m, y, w, h, r, cols=RB, seed=0, lean=0):
    """頭上を渡る太い根"""
    q = np.random.RandomState(seed); x = float(PATH(y)); P = [(x - w * 1.15, y - 1, -.6), (x - w * 1.0, y, h * .45), (x - w * .55, y + lean, h * .93), (x + w * .1, y + lean, h * 1.06), (x + w * .65, y, h * .86), (x + w * 1.0, y - .5, h * .36), (x + w * 1.2, y - 1, -.6)]; Q = m.tube(P, [r * 1.5, r * 1.05, r * .8, r * .66, r * .8, r * 1.05, r * 1.5], 'barkdry', None, 16, 8, .26, seed, cols=bark(*cols))
    for i in range(5): k = q.randint(6, len(Q) - 6); e = Q[k] + (q.uniform(-1, 1) * w * .3, q.uniform(-1, 1), -q.uniform(1, 3.4)); m.tube([Q[k], (Q[k] + e) / 2 + (q.uniform(-.6, .6), 0, .5), e], [r * .3, r * .2, r * .05], 'barkdry', None, 8, 5, .2, i, cols=bark(*cols))
    return Q
def amber(m, x, y, z, s, top, power=1.):
    """根から垂れる琥珀の灯り"""
    m.tube([(x, y, top), (x + .1, y, (z + top) / 2), (x, y, z + s)], [.05, .04, .04], 'barkdry', C('#5a3a2c'), 6, 3); m.push(x, y, z); m.lathe([(.001, -s * 1.1), (s * .42, -s * .7), (s * .62, -s * .1), (s * .42, s * .5), (.001, s * 1.1)], 'lamp', C('#ffb43c'), 12); m.pop(); lamp((x, y - s, z), power * s * 1.7, '#ffa040')

def a3():
    """朽葉の根窟：太い根と琥珀の灯りに囲まれた、落ち葉の積もる洞窟"""
    ground('#5a2c1c', '#8a4a26', '#5a4234', 2.6, h=cave); cobbles(['#7c6456', '#94786a', '#6a5650', '#a48a72'], 2.6, miss=.4, h=cave, mats=('block', 'block')); cavern('#3a2430', '#7c4c3c'); m = Mesh('roots')
    for i, (y, w, h, r) in enumerate(((17.5, 9.4, 13, 1.1), (24, 10.4, 14.4, 1.2), (31, 9.6, 13.4, 1.), (39, 11.6, 16, 1.4), (49, 11, 15.4, 1.2), (61, 13, 18, 1.6))): rootarch(m, y, w, h, r, seed=i, lean=(-1) ** i * 1.4)
    trunk(m, -9.2, 22, 1.4, 18, 1, RB, 'barkdry', 9, 3); trunk(m, 9.8, 26, 1.5, 18, -1, RB, 'barkdry', 9, 4); [amber(m, *p) for p in ((-6.2, 21, 7.4, .5, 12), (6.6, 22, 6.2, .55, 12), (-3.4, 29, 9.8, .5, 14), (4.6, 32, 8.4, .6, 14), (-7.4, 35, 6.4, .6, 15), (8, 41, 7, .7, 16), (-5, 46, 9, .7, 16), (3, 54, 10, .8, 17))]; m.build(); m = Mesh('maple')
    for x, y, r in ((-9, 58, 1.2), (10, 64, 1.3), (-14, 72, 1.5), (4, 86, 1.6), (-6, 90, 1.6), (15, 84, 1.6)): trunk(m, x, y, r, 18, 0, ('#5a3428', '#a87044'), 'barkdry'); m.leaves((x, y - 1, 16), (7, 5, 5), 900, .5, FA)
    canopy(m, [(x, y, z - abs(x) * .16, 1.7) for y, z in ((17, 13), (25, 16)) for x in (-9, -6.6, -4, 4.4, 7, 9.6)], FA, .27, 40); m.build(); litter(9000, FA, cave); m = Mesh('props'); [shroom(m, x, y, s, c, g, z=float(cave(x, y))) for x, y, s, c, g in ((-6.6, 16, .9, '#e8683c', None), (-6, 15.4, .6, '#e8683c', None), (6.8, 17.4, .9, '#ffb04a', True), (7.4, 17, .6, '#ffb04a', True), (-7.6, 27, 1.2, '#ffb04a', True), (6.6, 12.4, .6, '#e8683c', None))]; rubble(m, -7, 19, 8, .5, ['#6a5048', '#8a6a5a'], 1.4); rubble(m, 8, 21, 8, .6, ['#6a5048', '#8a6a5a'], 1.5); m.build()
    return dict(sun=[(4.6, '#ffc070', (.12, -.80, -.42), .05)], fill=(1.7, '#e88a78', (-.4, .7, -.6)), sky=('#ffb878', '#b05a4c', .95), lampk=150)

# ---- 月影の祭殿 ----
MS = ['#7c8cc0', '#94a4d0', '#6878ac', '#a8b8dc']
def flat(x, y): return np.asarray(x, float) * 0 + np.asarray(y, float) * 0.
def slabs(m, x0, x1, y0, y1, s, pal, z=0., gap=.05, miss=0.):
    for j, y in enumerate(np.arange(y0, y1, s)):
        for x in np.arange(x0 - (j % 2) * s * .5, x1, s):
            if R.rand() >= miss: h = R.uniform(0, .05); m.box(x + gap, x + s - gap, y + gap, y + s - gap, z - .3, z + h, 'polish', C(pal[R.randint(len(pal))], .08), .03)
def brazier(m, x, y, z, s, col='#6ac8ff', core='#e8fbff'):
    m.cyl((x, y, z), (x, y, z + 1.5 * s), .16 * s, .11 * s, 'mblock', C('#8c9ccc'), 10); m.push(x, y, z + 1.5 * s); m.lathe([(.1 * s, 0), (.42 * s, .22 * s), (.5 * s, .46 * s), (.4 * s, .44 * s), (.001, .3 * s)], 'gold', C('#c8a050'), 16)
    for k, (c, r, h) in enumerate(((col, .34, 1.15), (core, .19, .75))): m.push(0, -.12 * k, .34 * s); m.lathe([(.001, 0), (r * s, .22 * h * s), (r * .72 * s, .5 * h * s), (.001, h * s)], 'spore', C(c), 10); m.pop()
    m.pop(); lamp((x, y - .5 * s, z + 2.2 * s), 1.1 * s, col)
def banner(m, x, y, z, w, h, col='#3448a8', trim='#e0b860'):
    """三日月の紋の垂れ幕"""
    n = 9; F = lambda u, v: (x + u * w, y - .12 * math.sin(v * 5 + u * 4), z - v * h + (abs(u) * .9 if v == 1 else 0)); V = [F(u, v) for v in (0, .25, .5, .75, 1) for u in np.linspace(-.5, .5, n)]; m.add(V, [(j * n + i, j * n + i + 1, j * n + n + i + 1, j * n + n + i) for j in range(4) for i in range(n - 1)], 'cloth', [C(trim if i in (0, n - 2) or j == 3 and i % 2 else col) for j in range(4) for i in range(n - 1)]); m.cyl((x - w * .62, y, z), (x + w * .62, y, z), .07, .07, 'gold', C(trim), 8)
    P = [(x + math.cos(a) * r - (.16 if r < .4 else 0) * w, y - .2, z - h * .42 + math.sin(a) * r) for r in (.30 * w,) for a in np.linspace(.9, 5.4, 12)]; Q = [(x + .13 * w + math.cos(a) * .22 * w, y - .2, z - h * .42 + math.sin(a) * .22 * w) for a in np.linspace(1.1, 5.2, 12)]; m.add(P + Q, [(i, i + 1, 13 + i, 12 + i) for i in range(11)], 'gold', C('#ffe08c'))
def pavement(pal, x1=16): m = Mesh('floor'); slabs(m, -x1, x1, 5, 60, 1.7, pal, miss=.02); m.add([(-60, 4, -.2), (60, 4, -.2), (60, 90, -.2), (-60, 90, -.2)], [(0, 1, 2, 3)], 'ground', C('#1c2450')); m.build()

def a4():
    """月影の祭殿：満月を望む、列柱の参道"""
    pavement(MS); m = Mesh('temple'); S, G = '#a4b2dc', '#d8b060'
    for y in (21, 28.5, 36, 43.5, 51):
        for s in (-1, 1): column(m, s * 8.4, y, .95, 10.4, S, 'mblock', flute=14, z=0, base='#8090c4'); m.box(s * 8.4 - .5, s * 8.4 + .5, y - 1.3, y + 1.3, 1.3, 1.5, 'gold', C(G))
    for s in (-1, 1): m.box(min(s * 7.3, s * 9.6), max(s * 7.3, s * 9.6), 19, 53, 11.5, 13, 'mstone', C(S)); m.box(min(s * 7.1, s * 9.8), max(s * 7.1, s * 9.8), 18.8, 53.2, 13, 13.5, 'mblock', C('#8090c4')); m.box(min(s * 7.1, s * 7.3), max(s * 7.1, s * 7.3), 19, 53, 12, 12.3, 'gold', C(G)); column(m, s * 13.8, 24, 1., 12, S, 'mblock', flute=12, z=0); column(m, s * 14.6, 34, 1.05, 12, S, 'mblock', flute=12, z=0, broken=s < 0)
    for k in range(6): m.box(-7 + k * .2, 7 - k * .2, 55 + k * .9, 70, k * .42, k * .42 + .42, 'mblock', C(S, .05), .03)
    for s in (-1, 1): column(m, s * 5, 64, .9, 9, S, 'mblock', flute=12, z=2.5)
    m.box(-7, 7, 63, 65, 12.6, 14, 'mstone', C(S)); m.add([(-7.6, 62.8, 14), (7.6, 62.8, 14), (0, 62.8, 17.4), (-7.6, 65.2, 14), (7.6, 65.2, 14), (0, 65.2, 17.4)], [(0, 1, 2), (0, 2, 5, 3), (1, 4, 5, 2)], 'mblock', C(S)); [brazier(m, s * 5.6, y, 0, k) for y, k in ((18, 1.), (32, 1.25), (47, 1.5)) for s in (-1, 1)]
    for y in (24.7, 39.7): [banner(m, s * 7.5, y, 11, 1.5, 5) for s in (-1, 1)]
    rubble(m, -11.6, 20, 9, .6, MS, 1.2); rubble(m, 11.8, 27, 9, .6, MS, 1.2); vines(m, -8.4, 19.6, 11.4, 5, 10, ['#1c3a5c', '#2c5a74', '#4c8a94'], 1.4); vines(m, 8.6, 27, 11.4, 5, 10, ['#1c3a5c', '#2c5a74', '#4c8a94'], 1.4); m.build()
    return dict(sun=[(3.2, '#c4d8ff', (.10, -.78, -.52), .02), (.9, '#8aa0ff', (-.3, .5, -.8), .3)], fill=(.6, '#7c6ce0', (-.7, .5, -.4)), sky=('#3a4ca8', '#20285c', .55), lampk=80)

# ---- 樹心の聖域 ----
GL = ['#a4701c', '#dca02c', '#ffc83c', '#ffe478', '#fff8c4']; WS = ['#c4b896', '#d4c8a8', '#b0a482', '#ccbe94']
def a5():
    """樹心の聖域：黄金の葉が茂る、白い石造りの回廊"""
    ground('#4c7a38', '#a4c054', '#8a7c54', 3.2); cobbles(WS, 3.2, miss=.04, s=1.1, mats=PV); grass(8000, ['#4f8a38', '#7cb048', '#b4d45c', '#e4e87c']); m = Mesh('ruins'); S, G = '#ece2c8', '#e0b048'
    for y in (27, 36, 46, 57): arch(m, float(PATH(y)), y, 6.2, 8.6, .8, 1.3, S, z=float(height(0, y)) - .1, miss=(4, 5) if y == 36 else ()); arch(m, float(PATH(y)), y - .06, 6.0, 8.6, .84, .24, G, z=float(height(0, y)) - .1, legs=False, n=30, mat='gold', miss=range(8, 12) if y == 36 else ())
    for x, y, h in ((-10.4, 19, 5), (10.8, 18.4, 7), (-12.4, 27, 8), (13, 28, 5)): column(m, x, y, .8, h, S, broken=True, flute=12)
    rubble(m, -8.6, 21, 10, .5, WS, 1.4); rubble(m, 9, 25, 10, .55, WS, 1.4); vines(m, 0, 21, 14.6, 4, 16, GL[1:4], 5); vines(m, -7, 21, 8, 4, 8, ['#4c7a38', '#8cb84c'], 1); vines(m, 7, 30, 9, 4, 8, ['#4c7a38', '#8cb84c'], 1); m.build(); m = Mesh('trees'); BC = ('#8a7458', '#e0ccA0'.lower())
    for i, (x, y, r) in enumerate(((-13, 24, 1.1), (14, 23, 1.1), (-11.6, 36, 1.2), (12.4, 37, 1.2), (-15, 47, 1.4), (16, 49, 1.4), (-20, 34, 1.4), (21, 36, 1.4))): trunk(m, x, y, r, 18, 0, BC, seed=i); m.leaves((x, y, 17), (6, 5, 4.4), 1500, .36, GL)
    trunk(m, 0, 118, 11, 90, 0, ('#8a6438', '#e8c078'), roots=9, flare=1.5); [m.tube([(x, 106 - abs(x) * .1, z), (x * 1.05 + 1, 106, z + 14), (x * 1.2, 107, z + 30)], [.35, .3, .1], 'vein', C('#ffe48a'), 6, 6) for x, z in ((-6, 8), (-2, 14), (3, 10), (6, 18), (0, 26))]; canopy(m, [(x, y, z - abs(x) * .10, r) for y, z, r in ((17, 13.2, 2.1), (26, 18.4, 2.6), (60, 36, 6), (74, 40, 7)) for x in np.linspace(-y * .6, y * .6, 9)], GL, .3, 58); m.build(); litter(3400, GL[2:], size=.14)
    m = Mesh('plants'); flowers(m, 34, ['#ffffff', '#ffe890', '#ffd0a0']); [fern(m, x, y, s, ['#7cb048', '#b4d45c', '#e4e87c']) for x, y, s in ((-6.6, 15, 1.), (6.9, 14.4, 1.), (-7.4, 24, 1.2), (8, 21, 1.2))]; m.build()
    return dict(sun=[(4., '#ffe8b0', (.22, -.60, -.70), .03), (3.4, '#fff0c4', (-.2, .66, -.6), .3)], fill=(.8, '#a8b4f0', (-.7, .5, -.4)), sky=('#fff0c4', '#d8c088', 1.1))

# ---- 階層の主の広間 ----
def ring(x, y, r=9., cy=24): return 1 + (r - np.hypot(np.asarray(x), (np.asarray(y) - cy) * 1.0)) * .5
def runes(m, r, cy, col, n=20, z=.1, w=.10, mat='rune'):
    """床に刻まれた光の環"""
    for q, k in ((r, w), (r * .82, w * .6)):
        A = np.linspace(0, 2 * math.pi, 73); V = [(math.cos(a) * e, cy + math.sin(a) * e, z) for a in A for e in (q - k, q + k)]; m.add(V, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(72)], mat, C(col))
    for i in range(n): a = i / n * 2 * math.pi; m.push(math.cos(a) * r * .91, cy + math.sin(a) * r * .91, z, rz=math.degrees(a)); m.box(-.32, .32, -.06, .06, 0, .02, mat, C(col)); m.box(-.06 + (i % 3 - 1) * .2, .06 + (i % 3 - 1) * .2, -.26, .26, 0, .02, mat, C(col)); m.pop()

def b1():
    """樹冠の広間：環状に立つ石と、苔むした巨木"""
    ground('#1f4a2c', '#5a9440', '#56644a', 2.6); cobbles(ST, 2.6, miss=.08, mats=PV, keep=lambda x, y: np.maximum(ring(x, y), onpath(x, y, 2.2) * (np.asarray(y) < 40))); grass(8000, GR, skip=lambda x, y: ring(x, y) > .9 or onpath(x, y, 2.2) > .9 and y < 40); m = Mesh('giant'); BK = ('#54402f', '#a88458'); trunk(m, 0, 62, 9.5, 70, 0, BK, roots=11, seed=5, flare=1.8)
    for s in (-1, 1): branch(m, [(s * 6, 58, 17), (s * 13, 52, 22), (s * 20, 46, 21), (s * 27, 42, 24)], 2.2, .5, BK); branch(m, [(s * 4, 57, 24), (s * 9, 48, 28), (s * 12, 40, 26)], 1.5, .3, BK); trunk(m, s * 15.5, 30, 1.8, 30, s, BK, seed=8 + s); trunk(m, s * 20, 42, 2, 36, s, BK, seed=18 + s); trunk(m, s * 9.4, 15, 1.3, 22, s * .7, BK, seed=28 + s, roots=8)
    m.lathe([(.001, 0)] * 2, 'void', C('#000000'), 4); m.build(); m = Mesh('canopy'); sp = [(x + R.uniform(-1, 1), y, z - abs(x) * .14, r) for y, z, r, n in ((17, 13.6, 2.2, 9), (27, 19, 2.8, 9), (40, 27, 4, 9), (54, 34, 5, 9)) for x in np.linspace(-y * .62, y * .62, n)]; canopy(m, sp, LF, .28, 70); m.build(); m = Mesh('ruins')
    for i in range(9):
        a = math.pi * (.02 + i / 8 * .96); x, y = math.cos(a) * 11.4, 25 + math.sin(a) * 13; h = (4.2, 5.4, 3.4, 6, 4.6, 5.6, 3.8, 5, 4.4)[i]; m.push(x, y, float(height(x, y)), rz=math.degrees(a) + 90, rx=R.uniform(-5, 5), ry=R.uniform(-4, 4)); m.box(-1, 1, -.5, .5, -.5, h, 'mblock', C(ST[i % 5]), .16); m.box(-.12, .12, -.56, -.44, h * .3, h * .7, 'rune', C('#8affc0')); m.pop()
    runes(m, 7.2, 24, '#7dffb0', z=.24); vines(m, 0, 56, 22, 8, 20, LF, 9); vines(m, 0, 22, 14.4, 4, 14, LF, 10); m.build(); m = Mesh('plants'); [fern(m, x, y, s, LF[1:]) for x, y, s in ((-8.4, 17, 1.4), (8.6, 17.6, 1.4), (-11, 23, 1.6), (11.6, 24, 1.6), (-7.4, 12.6, 1), (7.6, 12.4, 1))]; [shroom(m, x, y, s, '#8affd0', True) for x, y, s in ((-7.8, 14.4, .7), (8, 14.8, .6), (-12, 30, 1.1), (12.4, 31, 1))]; flowers(m, 20, ['#ffb4d0', '#fff0b0', '#d8f0ff'], skip=lambda x, y: ring(x, y) > .8); m.build(); lamp((0, 48, 8), 5, '#d8ff9c')
    return dict(sun=[(4.6, '#fff0b0', (.16, -.42, -.88), .03), (1.1, '#c8ffd0', (-.2, .5, -.8), .3)], fill=(.8, '#6fb8c8', (-.7, .5, -.4)), sky=('#7cc4b0', '#4a7a5c', .6))

def b2():
    """水郷の深み：大滝と、水没した塔を望む円形の石舞台"""
    disc = lambda x, y: .22 * np.clip(ring(x, y, 9.4) * 2 - 1.4, 0, 1) - 1.1 + .9 * np.clip(ring(x, y, 9.4) * 1.4 - .6, 0, 1) + np.clip(np.abs(np.asarray(x, float)) - 17 - np.asarray(y, float) * .2, 0, 9) * .3
    ground('#1c4a48', '#3f8468', '#4a5c58', 3, h=disc); cobbles(['#7c9498', '#94aaa8', '#6a8288', '#a4b8b0'], h=disc, mats=PV, miss=.02, keep=lambda x, y: ring(x, y)); water('#1c6a78', -.12); m = Mesh('ruins'); S = '#9ab0ac'; runes(m, 7.4, 24, '#7af0ff', z=.2)
    for i in range(7):
        a = math.pi * (.0 + i / 6); x, y = math.cos(a) * 10.4, 25 + math.sin(a) * 11; b = i in (1, 4, 6); column(m, x, y, .8, (7, 4.4, 8, 8, 3.6, 8, 5)[i], S, z=-.5, broken=b)
    column(m, -13, 58, 4.6, 24, S, 'mstone', z=-2, broken=True); [m.box(-13 + math.cos(a) * 4.4 - .8, -13 + math.cos(a) * 4.4 + .8, 58 + math.sin(a) * 4.4 - .8, 58 + math.sin(a) * 4.4, z, z + 2.6, 'void', C('#0c2430')) for a in (-2.0, -1.1) for z in (5, 12, 18)]
    for x, w, y, h in ((9, 9, 82, 30), (-2.6, 4, 86, 27), (20, 4, 80, 26), (-26, 5, 84, 30)): falls(m, x, y, -.3, h, w)
    for x in np.arange(-46, 47, 4.4): b = R.uniform(3, 5); m.push(x, 92 + R.uniform(-3, 3), -2, rz=R.uniform(-20, 20)); m.box(-b, b, -4, 4, 0, R.uniform(26, 36), 'mblock', C('#4c6a68', .06), 1.2); m.pop()
    vines(m, 0, 88, 30, 9, 50, AQ[1:], 34); m.build(); m = Mesh('trees'); [willow(m, *q) for q in ((-12, 20, 1.1, 14), (12.6, 20, 1.1, 14), (18, 40, 1.5, 19), (-22, 38, 1.5, 19))]; m.build(); m = Mesh('canopy'); canopy(m, [(x, y, z - abs(x) * .16, r) for y, z, r in ((16, 13, 2.), (22, 17.4, 2.2)) for x in (-12, -9.4, -6.8, -4, 4.4, 7, 9.6, 12)], AQ, .27, 74); vines(m, -8, 17, 11.6, 4, 9, AQ[1:], 3); vines(m, 8.6, 17, 11.6, 4, 9, AQ[1:], 3); m.build()
    P_ = globals(); old = P_['wet']; P_['wet'] = lambda x, y: disc(x, y); pads(150); P_['wet'] = old
    return dict(sun=[(3., '#d8fff4', (.15, -.45, -.85), .06), (1.4, '#a8e8ff', (-.1, .6, -.6), .3)], fill=(.9, '#6fa8e0', (.7, .5, -.4)), sky=('#b4e4e8', '#5c9ca4', .9))

def b3():
    """根の大広間：巨大な琥珀を抱く、朽葉の洞"""
    big = lambda x, y: .25 * (n2(x, y, .4, 3) - .5) + np.clip(np.abs(np.asarray(x, float)) - 13, 0, 30) ** 1.5 * .16 + np.clip(np.asarray(y, float) - 46, 0, 40) * .10
    ground('#5a2c1c', '#8a4a26', '#5a4234', 2.6, h=big); cobbles(['#7c6456', '#94786a', '#6a5650', '#a48a72'], h=big, miss=.22, mats=('block', 'block'), keep=lambda x, y: ring(x, y, 8.6)); cavern('#3a2430', '#7c4c3c', 19, 78); m = Mesh('roots')
    for i, (y, w, h, r) in enumerate(((17, 11.4, 14.4, 1.2), (27, 15, 19, 1.6), (39, 17, 23, 1.9), (52, 19, 27, 2.2))): rootarch(m, y, w, h, r, seed=i + 20, lean=(-1) ** i * 2)
    def crystal(x, y, z, r, h, ax=0, ay=0): m.push(x, y, z, rx=ax, ry=ay); m.lathe([(r * .7, 0), (r, h * .3), (r * .86, h * .72), (.001, h)], 'ambr', C('#ffa02c'), 6, smooth=False); m.lathe([(r * .3, .3), (r * .52, h * .34), (r * .4, h * .66), (.001, h * .9)], 'lamp', C('#ffd46a'), 6, smooth=False) if r > 1 else None; m.pop()
    material('ambr', 'flat', .12, .42); [crystal(*q) for q in ((0, 54, 0, 4.2, 19), (-5.4, 52, 0, 2.6, 12, 0, -18), (5.8, 52, 0, 2.8, 13, 0, 17), (-9, 50, 0, 1.6, 7, 0, -30), (9.6, 50, 0, 1.7, 7.6, 0, 28), (-2.8, 49, 0, 1.4, 6, 10, -12), (3.2, 49, 0, 1.3, 5.4, 10, 14), (-11.4, 27, 0, .7, 2.8, 0, -14), (-10.6, 26, 0, .5, 1.8, 0, 14), (12, 28, 0, .8, 3.2, 0, 12), (11.2, 27, 0, .5, 1.9, 0, -16))]; lamp((0, 46, 8), 7, '#ffac48'); lamp((-9, 44, 4), 3, '#ff9038'); lamp((9, 44, 4), 3, '#ff9038'); lamp((-11, 25, 1.6), 1.6, '#ff9838'); lamp((11.6, 26, 1.8), 1.6, '#ff9838')
    for s in (-1, 1): [m.tube([(s * (3 + k * 2.4), 47 - k, -.5), (s * (4.4 + k * 2.2), 50, 4 + k), (s * (3.4 + k), 52, 9 + k * 2.4), (s * (5 + k * 2), 56, 18 + k * 2), (s * (8 + k * 3), 60, 30)], [.9, .8, .7, .8, 1.2], 'barkdry', None, 12, 6, .26, k, cols=bark(*RB)) for k in range(3)]
    [amber(m, *q) for q in ((-6.8, 21, 8.4, .55, 14), (7.4, 22, 7.6, .55, 14), (-9.6, 31, 9, .7, 18), (10, 33, 9.6, .7, 18), (-5, 38, 14, .7, 22), (5.6, 39, 13, .7, 22))]; m.build(); litter(9000, FA, big); m = Mesh('props'); [shroom(m, x, y, s, c, g, z=float(big(x, y))) for x, y, s, c, g in ((-7.6, 15.4, .9, '#e8683c', None), (-7, 15, .6, '#e8683c', None), (8, 16, .9, '#ffb04a', True), (-12, 22, 1.2, '#ffb04a', True))]; rubble(m, -9.6, 19, 9, .5, ['#6a5048', '#8a6a5a'], 1.4); rubble(m, 10, 20, 9, .6, ['#6a5048', '#8a6a5a'], 1.5); m.build()
    return dict(sun=[(2.4, '#ffb868', (.12, -.70, -.6), .1)], fill=(1.3, '#e88a78', (-.4, .7, -.6)), sky=('#e88a58', '#a0503c', .75), lampk=130)

def b4():
    """月の祭壇：満月を抱く環状の門と、星図の床"""
    pavement(MS, 22); m = Mesh('altar'); S, G = '#a4b2dc', '#e0b860'; runes(m, 7.6, 24, '#8ad8ff', 24, .09); runes(m, 3.4, 24, '#8ad8ff', 12, .09, .08)
    for k in range(5): m.box(-12 + k * .5, 12 - k * .5, 44 + k * 1.1, 62, k * .5, k * .5 + .5, 'mblock', C(S, .05), .03)
    for r0, r1, d, c, mt in ((8.2, 9.8, .8, S, 'mblock'), (7.9, 8.25, .9, G, 'gold'), (9.75, 10.05, .9, G, 'gold')):
        n = 40
        for i in range(n):
            a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n; P = [(math.cos(a) * q, math.sin(a) * q) for a, q in ((a0, r0), (a0, r1), (a1, r1), (a1, r0))]; V = [(p[0], 52 - d, 12.4 + p[1]) for p in P] + [(p[0], 52 + d, 12.4 + p[1]) for p in P]; m.add(V, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (2, 6, 7, 3)], mt, C(c, .06 if mt != 'gold' else 0))
    for i in range(8): a = i / 8 * 2 * math.pi + math.pi / 8; m.ball(math.cos(a) * 9, 51, 12.4 + math.sin(a) * 9, .5, 'rune', C('#a8e8ff'), 10)
    for s in (-1, 1):
        for i, (x, y, h, b) in enumerate(((12.4, 21, 10, False), (13.6, 30, 11, False), (14.8, 40, 12, False), (13.4, 50, 13, False))): column(m, s * x, y, 1.05, h, S, 'mblock', flute=14, z=0, base='#8090c4', broken=(i + s) % 4 == 3); m.box(s * x - .55, s * x + .55, y - 1.4, y + 1.4, 1.4, 1.6, 'gold', C(G))
        [brazier(m, s * x, y, 0, k) for x, y, k in ((8.6, 17, 1.1), (10, 33, 1.5))]; brazier(m, s * 8, 47.4, 1.5, 1.8); banner(m, s * 12.4, 19.7, 9.4, 1.5, 4.8); m.push(s * 6.6, 46, 1); m.box(-1.1, 1.1, -1, 1, 0, 1.4, 'mblock', C(S), .1); m.lathe([(.8, 1.4), (.95, 2.6), (.5, 4.2), (.62, 4.8), (.5, 5.6), (.001, 5.9)], 'mblock', C('#c4d0f0'), 14); m.pop()
    m.build(); return dict(sun=[(3.4, '#c4d8ff', (.04, -.80, -.50), .02), (.9, '#8aa0ff', (-.3, .5, -.8), .3)], fill=(.7, '#7c6ce0', (-.7, .5, -.4)), sky=('#3a4ca8', '#20285c', .6), lampk=80)

def b5():
    """世界樹の心臓：幹の洞に琥珀の心臓を宿す、黄金の聖域"""
    big = lambda x, y: .16 * (n2(x, y, .35, 3) - .5) + np.clip(np.abs(np.asarray(x, float)) - 13, 0, 30) * .10 + np.clip(np.asarray(y, float) - 44, 0, 40) * .06; ground('#4c7a38', '#b0c050', '#8a7c54', 3.2, h=big); cobbles(WS, h=big, miss=.03, s=1.1, mats=PV, keep=lambda x, y: np.maximum(ring(x, y, 9.4), onpath(x, y, 2.6) * (np.asarray(y) < 44))); WD = ('#7a5430', '#e4b878'); material('ambr', 'flat', .12, .42); material('hollow', 'flat', .9, .9)
    m = Mesh('giant'); trunk(m, 0, 68, 11.5, 80, 0, WD, roots=13, seed=9, flare=1.7, front=False); hz, yy = 12.6, 49.; S, G = '#ece2c8', '#e8b440'
    for i in range(11): # 幹を上る光の脈
        x = (i - 5) * 2.; z = np.linspace(0, 1, 12); X = x * (1.05 + .10 * np.sin(z * 8 + i)); m.tube(np.stack([X, 68 - np.sqrt(np.maximum(3, 12.4 ** 2 - X ** 2)) - .5, 4 + z * 36], -1), np.linspace(.20, .07, 12), 'vein', C('#ffdc7c'), 6, 3)
    for k in range(4): m.box(-9 + k * .9, 9 - k * .9, 42 + k * 1.2, 56, k * .5, k * .5 + .5, 'mblock', C(S, .05), .04); m.box(-9 + k * .9, 9 - k * .9, 41.95 + k * 1.2, 42.05 + k * 1.2, k * .5 + .34, k * .5 + .5, 'gold', C(G))
    for r0, r1, d, c, mt in ((7.2, 8.6, .6, S, 'mblock'), (6.95, 7.25, .7, G, 'gold'), (8.55, 8.85, .7, G, 'gold')): # 黄金の光背
        n = 48
        for i in range(n): a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n; P = [(math.cos(a) * q, math.sin(a) * q) for a, q in ((a0, r0), (a0, r1), (a1, r1), (a1, r0))]; V = [(p[0], yy + 3 - d, hz + p[1]) for p in P] + [(p[0], yy + 3 + d, hz + p[1]) for p in P]; m.add(V, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (2, 6, 7, 3)], mt, C(c, .06 if mt != 'gold' else 0))
    for i in range(16): # 光背の外側に並ぶ、葉をかたどった飾り
        a = i / 16 * 2 * math.pi + math.pi / 16; L = 3.4 if i % 2 else 2.2; u = np.array([math.cos(a), 0, math.sin(a)]); v = np.array([-math.sin(a), 0, math.cos(a)]); o = np.array([0, yy + 2.6, hz]) + u * 9; m.add([o, o + u * L * .45 + v * .62, o + u * L, o + u * L * .45 - v * .62, o + u * L * .45 + (0, -.35, 0)], [(0, 4, 1), (1, 4, 2), (2, 4, 3), (3, 4, 0)], 'gold', C('#ffd060')); m.ball(math.cos(a) * 7.9, yy + 2.2, hz + math.sin(a) * 7.9, .32, 'lamp', C('#ffc850'), 8)
    for q, mt, c in ((1., 'ambr', '#ff9a24'), (.66, 'lamp', '#ffb43c'), (.36, 'lamp', '#fff0b8')): m.push(0, yy - (1 - q) * 4.4, hz, rz=12); m.lathe([(.001, -6.2 * q), (2.5 * q, -2.1 * q), (2.8 * q, 1.2 * q), (.001, 5.4 * q)], mt, C(c), 6, smooth=False); m.pop() # 宙に浮く琥珀の心臓
    for i in range(10): a = i / 10 * 2 * math.pi; m.push(math.cos(a) * 4.6, yy - 1 + math.sin(a) * 2, hz + math.sin(a * 2 + 1) * 3.2, rz=a * 40, rx=20); m.lathe([(.001, -.7), (.26, 0), (.001, .6)], 'lamp', C('#ffc048'), 5, smooth=False); m.pop()
    for s in (-1, 1): branch(m, [(s * 8, 60, 22), (s * 15, 54, 27), (s * 22, 48, 26), (s * 30, 44, 29)], 2.4, .5, WD); trunk(m, s * 17, 31, 1.5, 30, s, WD, seed=8 + s); trunk(m, s * 22, 44, 1.8, 36, s, WD, seed=18 + s)
    lamp((0, 42, 10), 6, '#ffb850'); lamp((0, 38, 3), 2.4, '#ffc060'); runes(m, 7.8, 24, '#ffe07c', 24, .2)
    for x, y, h in ((-11, 20, 6), (11.4, 19.6, 7.6), (-12.4, 30, 9), (12.8, 31, 6)): column(m, x, y, .85, h, '#ece2c8', 'mblock', broken=h < 8, flute=12, z=float(big(x, y)))
    rubble(m, -10, 22, 8, .5, WS, 1.2); rubble(m, 10.6, 22, 8, .5, WS, 1.2); m.build(); m = Mesh('leaves'); canopy(m, [(x + R.uniform(-.8, .8), y, z - abs(x) * .15, r) for y, z, r, n in ((17, 13.8, 2.1, 9), (27, 19.4, 2.7, 9), (42, 30, 4.4, 9), (56, 37, 5.4, 9)) for x in np.linspace(-y * .62, y * .62, n)], GL, .29, 62); vines(m, -8, 17, 11.4, 4, 8, GL[1:4], 3); vines(m, 8.4, 17, 11.4, 4, 8, GL[1:4], 3); flowers(m, 34, ['#ffffff', '#ffe890', '#ffd0a0'], z=big, skip=lambda x, y: ring(x, y, 9.4) > .8); m.build(); grass(7000, ['#4f8a38', '#8cb848', '#c4d45c', '#f0ec84'], z=big, skip=lambda x, y: ring(x, y, 9.4) > .9 or onpath(x, y, 2.6) > .9 and y < 44); litter(3400, GL[1:], big, size=.15)
    return dict(sun=[(2.6, '#ffe8b0', (.20, -.50, -.82), .04), (1.9, '#fff0c4', (-.2, .66, -.6), .3)], fill=(.7, '#c8b4e0', (-.6, .5, -.5)), sky=('#fff0c4', '#c8a868', .62), lampk=90)

if __name__ == '__main__':
    t = time.time(); o = globals()[A[0]](); print(A[0], 'build', round(time.time() - t, 1), flush=True); go(A[1], int(A[2]), int(A[3]), **o); print('render', round(time.time() - t, 1), flush=True)
