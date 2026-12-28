# 建物の部品と、5つの施設の外観。各関数は、正面を -Y、足元の中央を原点として組み立てる
import math
import numpy as np
from kit import *

OAK, DARK, PALE = '#6b4630', '#46302a', '#a87c50'
WARM = '#ffb648'

def curve(t, flare=.42): return t + flare * (t * t - t)
def gable(m, x0, x1, y0, y1, ze, zr, cols, axis='y', over=.55, side=.6, flare=.42, tw=.5, th=.46, mat='tile', trim=OAK):
    """切妻の屋根。axis は棟の向き。軒先を反らせる"""
    if axis == 'x': m.push(rz=90); X0, X1, Y0, Y1 = y0, y1, -x1, -x0
    else: X0, X1, Y0, Y1 = x0, x1, y0, y1
    c = (X0 + X1) / 2; hw = (X1 - X0) / 2 + side; ya, yb = Y0 - over, Y1 + over; drop = (zr - ze) * side / hw * .8; e = ze - drop; L = yb - ya; S = math.hypot(hw, zr - e)
    zt = lambda t: e + (zr - e) * curve(t, flare)
    fl = lambda u, t: (c - hw * (1 - t), yb - L * u, zt(t) + .12); fr = lambda u, t: (c + hw * (1 - t), ya + L * u, zt(t) + .12)
    for f in (fl, fr): m.tiles(f, max(3, round(L / tw)), max(3, round(S / th)), mat, cols)
    n = 8; P = [(k / n) for k in range(n + 1)]
    for sx in (-1, 1): # 屋根の裏板
        V = []
        for t in P: V += [(c + sx * hw * (1 - t), ya + .1, zt(t)), (c + sx * hw * (1 - t), yb - .1, zt(t))]
        m.add(V, [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2)[::sx] for k in range(n)], 'wood', C(DARK))
        for k in range(n):
            for y in (ya, yb): m.beam((c + sx * hw * (1 - P[k]), y, zt(P[k]) - .02), (c + sx * hw * (1 - P[k + 1]), y, zt(P[k + 1]) - .02), .16, 'wood', C(trim, .06), .36, up=(0, 1, 0))
    for k in range(max(3, round(L / .55))): y = ya + (k + .5) * L / max(3, round(L / .55)); m.cyl((c, y - .3, zr + .1), (c, y + .27, zr + .16), .2, .24, mat, C(cols[0], .1), 8)
    if axis == 'x': m.pop()
def gablewall(m, x0, x1, y, ze, zr, mat, col, flare=.42, side=0):
    """切妻の三角の壁（正面向き）"""
    c, hw, n = (x0 + x1) / 2, (x1 - x0) / 2, 8; V = [(c, y, ze)]
    for k in range(-n, n + 1): t = 1 - abs(k) / n; V.append((c + hw * k / n, y, ze + (zr - ze) * curve(t, flare)))
    m.add(V, [(0, k + 1, k)[::1] for k in range(1, 2 * n + 1)], mat, col)
def cone(m, r, z0, z1, cols, over=.5, flare=.55, tw=.5, th=.46, mat='tile', c=(0, 0), bulge=0.):
    R_ = r + over; f = lambda u, t: (c[0] + math.cos(2 * math.pi * u) * R_ * (1 - t) * (1 + bulge * math.sin(math.pi * t)), c[1] + math.sin(2 * math.pi * u) * R_ * (1 - t) * (1 + bulge * math.sin(math.pi * t)), z0 + (z1 - z0) * curve(t, flare))
    m.tiles(f, max(8, round(2 * math.pi * R_ / tw)), max(4, round(math.hypot(R_, z1 - z0) / th)), mat, cols); m.lathe([(R_, z0 - .02), (.02, z0 + (z1 - z0) * .2)], 'wood', C(DARK), 20, c=c)
def window(m, x, y, z, w, h, frame=OAK, glow=WARM, arch=False, bars=(1, 1), box=None, shut=None, sill=True):
    """壁（y の平面、-Y 向き）に取り付ける窓。z は下端"""
    g = C(glow, .06); f = .13; n = 10
    if arch:
        A = [(x + w / 2 * math.cos(a), y - .03, z + h - w / 2 + w / 2 * math.sin(a)) for a in np.linspace(0, math.pi, n + 1)]; V = [(x + w / 2, y - .03, z)] + A + [(x - w / 2, y - .03, z)]; m.add(V, [tuple(range(len(V)))[::-1]], 'window', g)
        for a, b in zip(V[:-1], V[1:]): m.beam(a, b, f * 1.3, 'wood', C(frame, .05), .22, up=(0, 1, 0))
    else:
        m.add([(x - w / 2, y - .03, z), (x + w / 2, y - .03, z), (x + w / 2, y - .03, z + h), (x - w / 2, y - .03, z + h)], [(0, 1, 2, 3)], 'window', g)
        for a, b in (((x - w / 2 - f, z + h), (x + w / 2 + f, z + h)), ((x - w / 2, z), (x - w / 2, z + h)), ((x + w / 2, z), (x + w / 2, z + h))): m.beam((a[0], y - .05, a[1]), (b[0], y - .05, b[1]), f * 1.3, 'wood', C(frame, .05), .24, up=(0, 1, 0))
    for k in range(1, bars[0] + 1): X = x - w / 2 + w * k / (bars[0] + 1); m.beam((X, y - .06, z), (X, y - .06, z + h - (.04 if arch else 0)), .07, 'wood', C(frame), .07, up=(0, 1, 0))
    for k in range(1, bars[1] + 1): Z = z + (h - (w * .3 if arch else 0)) * k / (bars[1] + 1); m.beam((x - w / 2, y - .06, Z), (x + w / 2, y - .06, Z), .07, 'wood', C(frame), .07, up=(0, 1, 0))
    if sill: m.box(x - w / 2 - .22, x + w / 2 + .22, y - .32, y, z - .16, z, 'wood', C(frame, .08))
    if shut:
        for s in (-1, 1): X = x + s * (w / 2 + .1 + w * .24); m.box(X - w * .24, X + w * .24, y - .12, y - .01, z, z + h, 'wood', C(shut, .06)); m.box(X - w * .24, X + w * .24, y - .15, y - .12, z + h * .46, z + h * .54, 'wood', C(shut, .06))
    if box:
        m.box(x - w / 2 - .15, x + w / 2 + .15, y - .55, y - .1, z - .42, z - .1, 'wood', C(OAK, .08)); m.leaves((x, y - .36, z + .02), (w / 2 + .15, .24, .2), 46, .13, ['#2c5a34', '#4a8a42', '#7ab552'])
        for _ in range(11): m.ball(x + R.uniform(-.5, .5) * w * 1.1, y - .38 - R.rand() * .2, z + .1 + R.rand() * .16, .085, 'petal', C(box[R.randint(len(box))], .08), 6)
def roundwin(m, x, y, z, r, frame=OAK, glow=WARM, cross=True):
    A = np.linspace(0, 2 * np.pi, 17); V = [(x + r * math.cos(a), y - .04, z + r * math.sin(a)) for a in A]; m.add(V[:-1], [tuple(range(16))], 'window', C(glow, .05))
    for a, b in zip(V[:-1], V[1:]): m.beam(a, b, .17, 'wood', C(frame, .05), .26, up=(0, 1, 0))
    if cross: m.beam((x - r, y - .08, z), (x + r, y - .08, z), .08, 'wood', C(frame), .08); m.beam((x, y - .08, z - r), (x, y - .08, z + r), .08, 'wood', C(frame), .08, up=(0, 1, 0))
def door(m, x, y, w, h, col, z=0, stone=None, glow=None, iron='#c79a4a'):
    """上部が半円の扉"""
    n = 10; A = [(x + w / 2 * math.cos(a), z + h - w / 2 + w / 2 * math.sin(a)) for a in np.linspace(0, math.pi, n + 1)]; V = [(x + w / 2, y - .05, z)] + [(a, y - .05, b) for a, b in A] + [(x - w / 2, y - .05, z)]; m.add(V, [tuple(range(len(V)))[::-1]], 'window' if glow else 'wood', C(glow or col))
    k = max(3, round(w / .32))
    for i in range(k):
        X = x - w / 2 + (i + .5) * w / k; H = h - w / 2 + math.sqrt(max(0, (w / 2) ** 2 - (X - x) ** 2)); m.box(X - w / k / 2 + .02, X + w / k / 2 - .02, y - .13, y - .05, z, z + H - .04, 'wood', C(col, .12))
    for Z in (z + h * .22, z + h * .62): m.box(x - w / 2, x + w / 2, y - .17, y - .12, Z, Z + .12, 'gold', C(iron))
    m.ball(x + w * .28, y - .2, z + h * .42, .09, 'gold', C('#f0cf78'), 8)
    if stone:
        for i in range(13):
            a = math.pi * i / 12; m.push(x + (w / 2 + .2) * math.cos(a), y - .08, z + h - w / 2 + (w / 2 + .2) * math.sin(a), ry=-math.degrees(a)); m.box(-.21, .21, -.2, .12, -.17, .17, 'block', C(stone, .1)); m.pop()
        for s in (-1, 1):
            Z = z
            while Z < z + h - w / 2 - .15: q = .34 + .1 * R.rand(); X = x + s * (w / 2 + .2); m.box(X - .24 - .05 * (R.rand() > .5), X + .24, y - .28, y + .1, Z, Z + q - .03, 'block', C(stone, .1)); Z += q
    else:
        P = [(x + w / 2 + .1, z)] + [(x + (w / 2 + .1) * math.cos(a), z + h - w / 2 + (w / 2 + .1) * math.sin(a)) for a in np.linspace(0, math.pi, 9)] + [(x - w / 2 - .1, z)]
        for a, b in zip(P[:-1], P[1:]): m.beam((a[0], y - .1, a[1]), (b[0], y - .1, b[1]), .22, 'wood', C(OAK, .06), .3, up=(0, 1, 0))
def lantern(m, x, y, z, s=1., post=None, glow='#ffc45a', arm=None):
    """灯籠。post は地面の高さ、arm は壁側の x"""
    k = s * .2
    if post is not None: m.beam((x, y, post), (x, y, z), .12 * s, 'wood', C(DARK)); m.box(x - .16, x + .16, y - .16, y + .16, post, post + .3, 'block', C('#7d8a80'))
    if arm is not None: m.beam((arm, y, z + k * 2.6), (x, y, z + k * 2.6), .07, 'iron', C('#3a3436'))
    m.box(x - k, x + k, y - k, y + k, z, z + k * 2, 'lamp', C(glow)); m.box(x - k * 1.25, x + k * 1.25, y - k * 1.25, y + k * 1.25, z - k * .35, z, 'iron', C('#3a3030')); m.box(x - k * 1.5, x + k * 1.5, y - k * 1.5, y + k * 1.5, z + k * 2, z + k * 2.9, 'iron', C('#4a3a34'), taper=k * 1.2)
    LAMPS.append((np.array(m.T[-1] @ Vector((x, y - .3, z + k)))[:3], s, glow))
LAMPS = []
def barrel(m, x, y, r=.45, h=1.1, col=OAK, lie=False, z=0):
    m.push(x, y, z, rx=90 if lie else 0); m.lathe([(r * .82, 0), (r, h * .35), (r, h * .65), (r * .82, h), (.01, h - .03)], 'wood', C(col, .08), 14)
    for q in (.14, .36, .64, .86): w = r * (.82 + .18 * math.sin(math.pi * q)) + .025; m.cyl((0, 0, h * q - .035), (0, 0, h * q + .035), w, w, 'iron', C('#54504e'), 14, cap=False)
    m.pop()
def crate(m, x, y, s=.8, col=PALE, rz=0, z=0):
    m.push(x, y, z, rz=rz); m.box(-s / 2, s / 2, -s / 2, s / 2, 0, s, 'wood', C(col, .1))
    for Z in (0, s - .12): m.box(-s / 2 - .04, s / 2 + .04, -s / 2 - .04, s / 2 + .04, Z, Z + .12, 'wood', C(OAK, .1))
    for X in (-1, 1): m.box(X * s / 2 - .06, X * s / 2 + .06, -s / 2 - .05, -s / 2, 0, s, 'wood', C(OAK, .1))
    m.pop()
def pot(m, x, y, s=.4, col='#b0603c', plant=None, z=0):
    m.push(x, y, z); m.lathe([(s * .6, 0), (s, s * .7), (s * .8, s * 1.3), (s * .92, s * 1.45), (s * .7, s * 1.45)], 'block', C(col, .1), 12)
    if plant: m.leaves((0, 0, s * 2.1), s * 1.15, 90, .16, ['#25502f', '#3f7d3c', '#6fae4c', '#a4cf62']); [m.ball(*(R.randn(2) * s * .55), s * (2.3 + R.rand() * .7), .1, 'petal', C(plant, .1), 6) for _ in range(9)]
    m.pop()
def steps(m, x, w, y, n, rise, run, col='#93a08e', mat='mblock', z=0):
    """y から手前へ下る石段。上端の高さは z + n*rise"""
    for k in range(n): q = z + (n - k) * rise; X = -w / 2 - k * .06; m.box(x + X, x - X, y - (k + 1) * run, y - k * run + .05, z - .2, q, mat, C(col, .06))
def banner(m, x, y, z, w, h, cols, emblem='#f4d06a', kind='leaf'):
    n = 10; V = []
    for k in range(n + 1): q = k / n; yy = y - .12 - .06 * math.sin(q * 7); V += [(x - w / 2, yy, z - h * q), (x + w / 2, yy - .05 * math.cos(q * 5), z - h * q)]
    V += [(x, y - .14, z - h - w * .42)]; m.add(V, [(2 * k + 2, 2 * k + 3, 2 * k + 1, 2 * k) for k in range(n)] + [(2 * n, 2 * n + 2, 2 * n + 1)], 'cloth', C(cols))
    for s in (-1, 1): m.box(x + s * w * .42 - .05, x + s * w * .42 + .05, y - .24, y - .18, z - h, z, 'gold', C(emblem))
    m.beam((x - w * .62, y - .14, z + .05), (x + w * .62, y - .14, z + .05), .1, 'gold', C(emblem)); Z = z - h * .45
    m.beam((x, y - .27, Z - .62), (x, y - .27, Z + .3), .1, 'gold', C(emblem)); m.beam((x - .3, y - .27, Z - .32), (x + .3, y - .27, Z - .32), .1, 'gold', C(emblem)); m.push(x, y - .27, Z + .42); m.add([(0, 0, .42), (-.26, 0, 0), (0, 0, -.22), (.26, 0, 0)], [(0, 1, 2, 3)], 'gold', C(emblem)); m.pop()
def quoin(m, x, y, z0, z1, col, s=.46):
    z, k = z0, 0
    while z < z1 - .1: h = .42; w = s * (.62 if k % 2 else .85); m.box(x - w / 2, x + w / 2, y - w / 2, y + w / 2, z, min(z + h - .03, z1), 'block', C(col, .1)); z += h; k += 1
def ivy(m, x, y, z, w, h, n=260, cols=('#1f4a30', '#33703a', '#5a9a44', '#8cc255')):
    """壁を伝う蔦。上端から垂れる"""
    for k in range(5): X = x + (R.rand() - .5) * w; H = h * (.45 + .55 * R.rand()); m.leaves((X, y - .1, z - H / 2), (w * .16, .14, H / 2), n // 5, .16, list(cols), shell=.1)
def smoke(m, x, y, z): SMOKE.append(np.array(m.T[-1] @ Vector((x, y, z)))[:3])
SMOKE = []

# ---- ギルド：石造りの大広間と物見の塔 ----
def guild(m):
    ST, BL, GO = '#aab0a8', ['#2f5488', '#3a67a0', '#4b7eb8', '#284a7c'], '#f4d06a'
    m.box(-3.5, 3.9, -.2, 8, -.6, .45, 'mblock', C('#7f8c84')); m.box(-3.2, 3.6, 0, 8, .4, 5.4, 'stone', C(ST)); gablewall(m, -3.2, 3.6, 0, 5.4, 10.4, 'stone', C(ST)); gable(m, -3.2, 3.6, 0, 8, 5.4, 10.6, BL, over=.45, side=.55, flare=.25, trim='#5a5f6a')
    for x in (-3.2, 3.6): quoin(m, x, 0, .4, 5.4, '#d2d6c6', .8); m.box(x - .3, x + .3, -.75, .1, .4, 3.6, 'stone', C('#9aa29c')); m.box(x - .36, x + .36, -.85, .1, 3.6, 3.9, 'block', C('#d2d6c6'), taper=.12)
    m.box(-3.3, 3.7, -.14, 0, 4.9, 5.2, 'block', C('#d2d6c6'))
    door(m, .2, 0, 2.3, 3.2, '#7a4a2c', .45, stone='#d8dac8'); steps(m, .2, 3.8, -.1, 3, .16, .42)
    roundwin(m, .2, -.08, 7.1, 1.05, '#c8a050', '#7fd4ff'); m.beam((-.55, -.2, 6.35), (.95, -.2, 7.85), .09, 'gold', C(GO), up=(0, 1, 0)); m.beam((.95, -.2, 6.35), (-.55, -.2, 7.85), .09, 'gold', C(GO), up=(0, 1, 0))
    for x in (-2.1, 2.5): banner(m, x, 0, 4.75, 1.05, 2.5, '#2c5aa6'); lantern(m, x + (.95 if x < 0 else -.95), -.4, 2.5, 1.1)
    # 紋章の盾（交差した剣）
    m.push(.2, -.3, 4.55); V = [(0, 0, -.95), (.62, 0, -.35), (.7, 0, .55), (0, 0, .75), (-.7, 0, .55), (-.62, 0, -.35)]; m.add([(a * 1.18, .04, c * 1.18) for a, b, c in V], [(0, 1, 2, 3, 4, 5)], 'gold', C(GO)); m.add([(a, -.02, c) for a, b, c in V], [(0, 1, 2, 3, 4, 5)], 'cloth', C('#a8323a'))
    for s in (-1, 1): m.beam((-.9 * s, -.12, -.8), (.9 * s, -.12, 1.05), .13, 'iron', C('#e6eef0'), .05, up=(0, 1, 0)); m.beam((-.85 * s, -.16, -.4), (-.4 * s, -.16, -.72), .13, 'gold', C(GO), up=(0, 1, 0))
    m.pop()
    # 物見の塔
    m.push(-5.2, 2.6); m.lathe([(2.35, -.6), (2.2, .6), (2.0, 1), (1.95, 9)], 'stone', C(ST), 22); m.lathe([(1.95, 8.6), (2.4, 9.2), (2.4, 10), (2.15, 10)], 'stone', C('#c4c8ba'), 22)
    for k in range(11): a = 2 * math.pi * k / 11; m.push(2.27 * math.cos(a), 2.27 * math.sin(a), 10, rz=math.degrees(a)); m.box(-.16, .16, -.38, .38, 0, .55, 'block', C('#d2d6c6', .06)); m.pop()
    m.lathe([(1.75, 10), (1.75, 11.1)], 'stone', C(ST), 18); cone(m, 1.75, 11, 15.6, BL, over=.6, flare=.5, tw=.46)
    for z, a in ((2.4, 0), (5.2, .3), (7.6, -.1)): m.push(rz=math.degrees(a)); window(m, 0, -1.98, z, .62, 1.35, '#c4c8ba', arch=True, bars=(0, 1), sill=False); m.pop()
    for a in (-1.1, -.35, .4, 1.15): m.push(rz=math.degrees(a)); window(m, 0, -1.76, 10.25, .5, .72, '#5a4a40', bars=(0, 0), sill=False); m.pop()
    m.cyl((0, 0, 15.4), (0, 0, 18), .07, .05, 'gold', C(GO), 8); m.ball(0, 0, 18, .17, 'gold', C(GO), 8); V = [(0, 0, 17.8), (0, 0, 16.7)]; F = []
    for k in range(1, 9): q = k / 8; V += [(2.5 * q, -.3 * math.sin(q * 6), 17.8 - .2 * q + .12 * math.sin(q * 6)), (2.5 * q, -.3 * math.sin(q * 6), 16.7 + (.55 if k == 8 else .15 * q) + .12 * math.sin(q * 6))]; F.append((2 * k - 2, 2 * k - 1, 2 * k + 1, 2 * k))
    m.add(V, F, 'cloth', C('#2f62b4')); m.pop()
    # 翼棟
    m.box(3.6, 7, 1.6, 7, -.3, 3.7, 'stone', C(ST)); gable(m, 3.8, 7, 1.6, 7, 3.7, 6.4, BL, axis='x', over=.35, side=.45, flare=.3, trim='#5a5f6a'); quoin(m, 7, 1.6, 0, 3.7, '#d2d6c6', .7)
    for x in (4.75, 6.1): window(m, x, 1.6, 1.3, .75, 1.5, '#c4c8ba', arch=True, bars=(1, 1), sill=True)
    # 武器の棚と訓練用の人形
    for x in (4.4, 5.9): m.beam((x, .7, 0), (x, .9, 1.35), .12, 'wood', C(OAK))
    for z in (.45, 1.1): m.beam((4.3, .75, z), (6, .75, z), .1, 'wood', C(OAK))
    for i, x in enumerate((4.6, 4.95, 5.3, 5.65)): m.beam((x, .55, .1), (x, .8, 1.9), .08, 'iron' if i % 2 else 'wood', C('#c8d2d6' if i % 2 else PALE)); m.push(x, .8, 1.95); m.add([(0, -.05, .42), (-.13, 0, 0), (.13, 0, 0)], [(0, 1, 2)], 'iron', C('#e6eef0')); m.pop()
    m.beam((-2.4, -2.1, 0), (-2.4, -2.1, 1.9), .14, 'wood', C(OAK)); m.beam((-3.05, -2.1, 1.35), (-1.75, -2.1, 1.35), .13, 'wood', C(OAK)); m.lathe([(.22, .75), (.34, 1.1), (.3, 1.55), (.1, 1.65)], 'cloth', C('#c8a468'), 10, c=(-2.4, -2.1)); m.ball(-2.4, -2.1, 1.92, .26, 'cloth', C('#d2b070'), 10)
    ivy(m, 3, -.02, 5, 1, 2.6, 160); ivy(m, 6.6, 1.55, 3.6, .9, 2, 120)

# ---- ショップ：縞の日除けと大きな薬瓶の看板 ----
def shop(m):
    PL, RD = '#f0dcb0', ['#b8402c', '#cf5636', '#e07048', '#a23628']
    m.box(-4, 4, 0, 5.6, -.2, .55, 'mstone', C('#8a958a')); m.box(-3.9, 3.9, .06, 5.5, .5, 3.1, 'plaster', C(PL)); m.box(-4.2, 4.2, -.45, 5.6, 3.1, 3.4, 'wood', C(OAK)); m.box(-4.1, 4.1, -.35, 5.5, 3.4, 4.5, 'plaster', C(PL))
    for x in np.linspace(-4, 4, 9): m.beam((x, -.5, 3), (x, .1, 3), .2, 'wood', C(DARK))
    for x in (-3.9, .55, 2.95, 3.9): m.beam((x, 0, .5), (x, 0, 3.1), .24, 'wood', C(OAK, .06))
    for x in (-4.1, -2.4, -.8, .8, 2.4, 4.1): m.beam((x, -.38, 3.4), (x, -.38, 4.6), .2, 'wood', C(OAK, .06))
    for a, b in ((-4.1, -2.4), (2.4, 4.1)): m.beam((a, -.4, 3.45), (b, -.4, 4.5), .15, 'wood', C(OAK), up=(0, 1, 0)); m.beam((b, -.4, 3.45), (a, -.4, 4.5), .15, 'wood', C(OAK), up=(0, 1, 0))
    gable(m, -4.1, 4.1, -.35, 5.5, 4.5, 8, RD, axis='x', over=.5, side=.75, flare=.5, tw=.5, th=.44)
    for s in (-1, 1): m.push(s * 4.1, 2.57, 0, rz=90 * s); gablewall(m, -2.9, 2.9, 0, 4.4, 7.7, 'plaster', C(PL), .5); m.pop()
    # 屋根窓
    m.push(-1.9, -.1); m.box(-.95, .95, 0, 2.4, 4.7, 6.1, 'plaster', C(PL)); gablewall(m, -.95, .95, 0, 6.1, 7.2, 'plaster', C(PL), .3); gable(m, -.95, .95, 0, 2.6, 6.1, 7.35, RD, over=.3, side=.32, flare=.3, tw=.42, th=.38); roundwin(m, 0, 0, 5.85, .5, OAK, '#ffc860'); m.pop()
    # 陳列台と日除け
    m.box(-3.75, .4, .02, .1, 1, 2.75, 'window', C('#ffcf78')); m.box(-3.9, .55, -1.05, .1, .1, 1, 'wood', C('#8a5a38')); m.box(-4, .65, -1.15, .1, 1, 1.13, 'wood', C(PALE))
    for x in np.linspace(-3.7, .35, 6): m.box(x - .3, x + .3, -1.12, -1.05, .22, .86, 'wood', C('#a06c42', .1))
    n = 11
    for k in range(n):
        x0, x1 = -4.15 + 4.95 * k / n, -4.15 + 4.95 * (k + 1) / n; c = C('#d8433a' if k % 2 == 0 else '#fbf0d6'); m.add([(x0, -.1, 3.0), (x1, -.1, 3.0), (x1, -1.75, 2.35), (x0, -1.75, 2.35)], [(3, 2, 1, 0)], 'cloth', c); xm = (x0 + x1) / 2; m.add([(x0, -1.75, 2.35), (x1, -1.75, 2.35), (x1, -1.79, 2.12), (xm, -1.8, 1.96), (x0, -1.79, 2.12)], [(4, 3, 2, 1, 0)], 'cloth', c)
    for x in (-4.05, .7): m.beam((x, -1.7, 0), (x, -1.7, 2.35), .11, 'wood', C(PALE))
    # 品物：薬瓶、果物、巻物
    G = ['#e2483c', '#38b6e8', '#63cf5a', '#b46ae6', '#ffc53a']
    for i, x in enumerate(np.linspace(-3.6, -1.6, 7)):
        y = -.72 + .25 * (i % 2); m.push(x, y, 1.13); m.lathe([(.13, 0), (.19, .14), (.17, .26), (.07, .36), (.07, .46)], 'glass', C(G[i % 5]), 10); m.ball(0, 0, .5, .07, 'wood', C(PALE), 6); m.pop()
    for x, c in ((-1.1, '#e8542e'), (-.5, '#8fc83c'), (.1, '#f0b23a')):
        m.box(x - .28, x + .28, -1.05, -.4, 1.13, 1.28, 'wood', C(OAK)); [m.ball(x + R.uniform(-.2, .2), -.72 + R.uniform(-.25, .25), 1.34 + R.rand() * .1, .12, 'block', C(c, .12), 8) for _ in range(12)]
    for i, x in enumerate(np.linspace(-3.5, .1, 9)): m.box(x - .13, x + .13, -.02, .02, 1.75, 2.1 + .2 * (i % 2), 'wood', C(['#8c3a34', '#3a5a8c', '#7a5a2c', '#3c7a4c'][i % 4]))
    m.box(-3.7, .35, -.1, .02, 1.68, 1.76, 'wood', C(OAK))
    door(m, 1.75, 0, 1.45, 2.45, '#3f7a62', .3); steps(m, 1.75, 2.1, 0, 2, .16, .4); window(m, 3.4, .05, 1.3, .62, 1.1, box=None); 
    for x in (0, 1.6, -3.3 + 6.6): window(m, x if x < 3 else 3.25, -.36, 3.55, .7, .8, box=['#ff7a9a', '#ffd34a', '#ffffff'] if x == 1.6 else None)
    # 薬瓶の看板
    m.push(2.55, -1.1, 4.9); m.beam((0, 1.2, 1.9), (0, -.35, 1.9), .14, 'iron', C('#3a3436')); m.cyl((0, 0, 1.5), (0, 0, 1.9), .03, .03, 'iron', C('#3a3436'), 6)
    m.lathe([(.05, -.05), (.62, .05), (.82, .45), (.7, .85), (.28, 1.1), (.24, 1.35), (.32, 1.42), (.02, 1.45)], 'glass', C('#2fd0c0'), 18); m.lathe([(.2, 1.4), (.22, 1.62), (.02, 1.64)], 'wood', C(PALE), 10); m.lathe([(.835, .4), (.845, .5)], 'gold', C('#f4d06a'), 18); LAMPS.append((np.array(m.T[-1] @ Vector((0, -.9, .5)))[:3], 1.0, '#4cf0dc')); m.pop()
    m.box(3.05, 3.75, 3.6, 4.4, 6.2, 9.1, 'stone', C('#a88a78')); m.box(2.95, 3.85, 3.5, 4.5, 9, 9.25, 'block', C('#c4a890')); smoke(m, 3.4, 4, 9.4)
    lantern(m, 2.72, -.35, 2.15, .9); crate(m, 3.4, -1, .85, rz=8); crate(m, 4.35, -.75, .7, rz=-12); crate(m, 3.55, -.95, .55, rz=25, z=.85); barrel(m, 4.4, -1.75, .4, 1); [m.ball(4.4 + R.uniform(-.2, .2), -1.75 + R.uniform(-.2, .2), 1.05, .13, 'block', C('#e0503a', .1), 8) for _ in range(8)]
    pot(m, -4.65, -1.2, .4, plant='#ff86a8'); pot(m, -4.6, -.2, .34, '#7a8c9c', plant='#ffe066'); ivy(m, 3.9, -.42, 4.5, .7, 1.8, 120)

# ---- 宿屋：生きた大樹の幹をくり抜いた宿 ----
def inn(m):
    TR, VI = '#9a6e48', ['#6a4a94', '#7d5aa8', '#9270bc', '#583c80']
    n, h = 56, 28; A = np.linspace(0, 2 * np.pi, n + 1); V, uv, F = [], [], []
    for j in range(h + 1):
        z = -.6 + 10 * j / h
        for a in A: q = 3.15 - .035 * z + 1.7 * math.exp(-(z + .6) / 1.1) * (.55 + .45 * math.cos(a * 7 + 1)) + .16 * math.cos(a * 17 + z * .5) + .12 * math.cos(a * 29 - z * .3); V.append((q * math.cos(a), q * math.sin(a) + 3.2, z)); uv.append((a * 3.2, z))
    k = n + 1; F = [(j * k + i, j * k + i + 1, j * k + k + i + 1, j * k + k + i) for j in range(h) for i in range(n)]; m.add(V, F, 'bark', C(TR), uv=uv, smooth=True)
    P = lambda a, r=3.25: (r * math.sin(math.radians(a)), 3.2 - r * math.cos(math.radians(a)))
    m.push(0, 3.2); cone(m, 3.5, 8.6, 14.2, VI, over=1.5, flare=.62, tw=.62, th=.52, mat='mtile'); m.lathe([(4.9, 8.55), (3.2, 8.2)], 'wood', C(DARK), 24)
    for a in range(0, 360, 20): m.beam((3.1 * math.cos(math.radians(a)), 3.1 * math.sin(math.radians(a)), 7.7), (4.6 * math.cos(math.radians(a)), 4.6 * math.sin(math.radians(a)), 8.6), .18, 'wood', C(OAK, .08))
    m.tube([(0, 0, 13.4), (.2, 0, 14.6), (.9, -.2, 15.4), (1.5, -.3, 15.5)], [.32, .22, .14, .06], 'barkdry', C(TR), 8); m.leaves((.6, -.2, 15.5), (1.2, .9, .7), 230, .26, ['#2c6a3a', '#4c9a44', '#86c654', '#c4e676'], droop=.3)
    # 屋根窓
    for a in (-32, 34): m.push(rz=a); m.push(0, -3.75, 9.2); m.box(-.75, .75, 0, 1.8, -.2, 1.15, 'plaster', C('#f0dcc0')); gablewall(m, -.75, .75, 0, 1.15, 2.05, 'plaster', C('#f0dcc0'), .3); gable(m, -.75, .75, 0, 2, 1.15, 2.2, VI, over=.3, side=.32, flare=.3, tw=.42, th=.36); window(m, 0, 0, .25, .8, 1.05, arch=True); m.pop(); m.pop()
    # 回廊
    for z, r in ((4.3, 4.5),):
        m.lathe([(3, z - .18), (r, z - .18), (r, z), (3, z)], 'wood', C(PALE), 40, smooth=False)
        for a in range(-100, 105, 8): x, y = r * .97 * math.sin(math.radians(a)), -r * .97 * math.cos(math.radians(a)); m.beam((x, y, z), (x, y, z + .95), .1, 'wood', C(OAK, .1))
        for q in (.55, .95): m.tube([(r * .97 * math.sin(math.radians(a)), -r * .97 * math.cos(math.radians(a)), z + q) for a in range(-100, 105, 10)], .06, 'wood', C(OAK), 6, 2)
        for a in range(-90, 95, 22): s, c = math.sin(math.radians(a)), -math.cos(math.radians(a)); m.beam((3.2 * s, 3.2 * c, z - 1.3), (r * .92 * s, r * .92 * c, z - .15), .16, 'wood', C(OAK, .1))
        for a in (-62, -20, 22, 64): s, c = math.sin(math.radians(a)), -math.cos(math.radians(a)); m.leaves((r * s, r * c, z + .15), (.55, .3, .3), 80, .15, ['#2c5a34', '#4a8a42', '#7ab552']); [m.ball(r * s + R.uniform(-.45, .45), r * c - .15 + R.uniform(-.15, .1), z + .25 + R.rand() * .2, .09, 'petal', C(['#ff8ab0', '#ffe06a', '#fff4f8', '#c89aff'][R.randint(4)], .06), 6) for _ in range(12)]
    m.pop()
    for a, z, r in ((-58, 6.3, .5), (-28, 6.2, .55), (30, 6.2, .55), (60, 6.3, .5), (-52, 2.2, .55), (50, 2.2, .55)): m.push(*P(a, 3.12), rz=a); roundwin(m, 0, 0, z, r, OAK, '#ffb04a'); m.pop()
    m.push(0, 3.2); m.push(0, -3.13); window(m, 0, 0, 4.4, 1.15, 2, '#5a3c50', '#ffc468', arch=True, bars=(1, 2), sill=False); m.pop(); m.pop()
    door(m, 0, -.35, 1.75, 2.7, '#8a4a52', .25, stone='#c8c0a8'); steps(m, 0, 2.9, -.45, 2, .15, .42); gable(m, -1.35, 1.35, -1.5, 0, 3.1, 4.05, VI, over=.15, side=.35, flare=.35, tw=.42, th=.36); [m.beam((s * 1.45, -1.45, 0), (s * 1.45, -1.45, 3), .17, 'wood', C(OAK)) for s in (-1, 1)]
    for s in (-1, 1): lantern(m, s * 1.05, -1.5, 2.15, .85)
    # 離れ：小さな塔
    m.push(5, 2.2); m.lathe([(2.1, -.5), (1.85, .4), (1.75, 4.2)], 'plaster', C('#ecdcc4'), 22); [m.beam((1.8 * math.cos(q), 1.8 * math.sin(q), 0), (1.76 * math.cos(q), 1.76 * math.sin(q), 4.2), .2, 'wood', C(OAK, .06)) for q in np.linspace(0, 2 * np.pi, 9)[:-1]]; m.lathe([(1.87, 2.05), (1.87, 2.25)], 'wood', C(OAK), 22)
    cone(m, 1.8, 4.1, 7.4, VI, over=.85, flare=.6, tw=.5, th=.46, mat='mtile'); m.ball(0, 0, 7.5, .2, 'gold', C('#f4d06a'), 8)
    for a in (-25, 32): m.push(rz=a); window(m, 0, -1.8, 2.55, .75, 1.05, arch=True); window(m, 0, -1.84, .6, .75, 1.05, arch=True, box=['#ff8ab0', '#ffe06a']); m.pop()
    m.pop()
    m.box(-2.2, -1.5, 5.2, 5.9, 9.5, 13.4, 'stone', C('#a8a094')); m.box(-2.3, -1.4, 5.1, 6, 13.3, 13.55, 'block', C('#c4bca8')); smoke(m, -1.85, 5.5, 13.7)
    # 三日月の看板
    m.push(-3.5, -1.1, 5.0); m.tube([(1, 2.2, 1.9), (.5, .8, 2.2), (0, 0, 2.05)], .1, 'wood', C(DARK), 6, 3); m.cyl((0, 0, 1.25), (0, 0, 2.05), .03, .03, 'iron', C('#3a3436'), 6); V = [(1.0 * math.cos(a), .0, 1.0 * math.sin(a)) for a in np.linspace(math.radians(70), math.radians(330), 18)] + [(.33 + .78 * math.cos(a), 0, -.14 + .78 * math.sin(a)) for a in np.linspace(math.radians(318), math.radians(84), 18)]
    k = len(V); W = [(x, -.1, z + .45) for x, _, z in V] + [(x, .1, z + .45) for x, _, z in V]; m.add(W, [(i, i + 1, k - 2 - i, k - 1 - i) for i in range(17)] + [(i, (i + 1) % k, k + (i + 1) % k, k + i)[::-1] for i in range(k)], 'glass', C('#ffe07a')); m.ball(.45, -.1, .6, .16, 'lamp', C('#fff0b0'), 8); LAMPS.append((np.array(m.T[-1] @ Vector((0, -.8, .4)))[:3], 1.2, '#ffe08a')); m.pop()
    pot(m, -2.3, -1.3, .4, '#8a7ab0', plant='#e6a0ff'); pot(m, 2.3, -1.2, .4, '#8a7ab0', plant='#ffd0e0'); m.leaves((-4.2, .6, .5), (1.1, .9, .8), 230, .22, ['#25502f', '#3f7d3c', '#6fae4c', '#a4cf62'])

# ---- 酒場：横たえた巨大な酒樽 ----
def tavern(m):
    AM, PL = ['#b8742c', '#d08a34', '#e4a448', '#9c5e26'], '#f2d8a4'
    # 樽の胴
    Rb, L, cx, cz = 2.95, 6.2, 1.35, 2.75; m.box(cx - 2.7, cx + 2.7, .2, L, -.2, .8, 'mstone', C('#8a8a7c'))
    prof = lambda q: Rb * (.88 + .12 * math.sin(math.pi * q)); k = 26
    for i in range(k):
        a0, a1 = 2 * math.pi * i / k + .012, 2 * math.pi * (i + 1) / k - .012; c = C('#a8683a', .16); V, F, uv = [], [], []
        for j in range(9): q = j / 8; r = prof(q); V += [(cx + r * math.cos(a), L * q, cz + r * math.sin(a)) for a in (a0, a1)]; uv += [(0, L * q), (.7, L * q)]
        m.add(V, [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2)[::-1] for j in range(8)], 'wood', c, uv=uv)
        r = prof(0); m.add([(cx + (r - e) * math.cos(a), y, cz + (r - e) * math.sin(a)) for e, y in ((0, 0), (.3, 0), (.3, .35)) for a in (a0, a1)], [(0, 1, 3, 2), (2, 3, 5, 4)], 'wood', C('#c88a50', .1))
    for q in (.05, .22, .42, .62, .82): r = prof(q) + .05; m.cyl((cx, L * q - .16, cz), (cx, L * q + .16, cz), r, r, 'gold', C('#c86a34'), 40, cap=False)
    r = prof(0) - .3
    for i in range(13): # 鏡板
        x0, x1 = -r + 2 * r * i / 13, -r + 2 * r * (i + 1) / 13; z = lambda x: math.sqrt(max(.001, r * r - x * x)); m.add([(cx + x0 + .015, .3, cz - z(x0)), (cx + x1 - .015, .3, cz - z(x1)), (cx + x1 - .015, .3, cz + z(x1)), (cx + x0 + .015, .3, cz + z(x0))], [(0, 1, 2, 3)], 'wood', C('#c08048', .13), uv=[(0, 0), (.4, 0), (.4, 4), (0, 4)])
    m.beam((cx - r, .2, cz + .95), (cx + r, .2, cz + .95), .3, 'wood', C(OAK), .16, up=(0, 1, 0))
    door(m, cx, .18, 1.6, 2.65, '#6a3a26', .35, iron='#e0a850'); steps(m, cx, 2.4, .1, 2, .18, .42)
    for s in (-1, 1): roundwin(m, cx + s * 1.62, .18, cz - .15, .5, DARK, '#ffae3c'); lantern(m, cx + s * 1.0, -.1, 3.15, .85)
    # ジョッキの看板
    m.push(cx, .05, 4.95); m.lathe([(.5, -.62), (.55, -.5), (.5, .35), (.52, .42)], 'glass', C('#f0a22c'), 16); m.lathe([(.56, -.35), (.56, -.22)], 'gold', C('#f4d06a'), 16); m.lathe([(.55, .08), (.55, .2)], 'gold', C('#f4d06a'), 16)
    for x, y, z, q in ((0, 0, .5, .42), (-.35, -.1, .48, .28), (.36, -.12, .5, .3), (.1, -.3, .42, .28), (-.15, -.2, .68, .28), (-.52, -.2, .3, .17)): m.ball(x, y, z, q, 'foam', C('#fff6e0'), 10)
    m.tube([(.5, 0, .2), (.95, 0, .22), (1.0, 0, -.2), (.5, 0, -.4)], .1, 'gold', C('#f4d06a'), 8, 4); LAMPS.append((np.array(m.T[-1] @ Vector((0, -.9, 0)))[:3], 1.0, '#ffb84a')); m.pop()
    # 棟続きの母屋
    m.box(-5, -1.5, .6, 5.6, -.2, .6, 'mstone', C('#8a8a7c')); m.box(-4.9, -1.5, .7, 5.5, .5, 3.2, 'plaster', C(PL)); gable(m, -5, -1.2, .7, 5.5, 3.2, 6.2, AM, axis='x', over=.35, side=.7, flare=.45, tw=.48, th=.44)
    m.push(-4.95, 3.1, rz=-90); gablewall(m, -2.4, 2.4, 0, 3.1, 6, 'plaster', C(PL), .45); m.pop()
    for x in (-4.9, -3.2, -1.7): m.beam((x, .64, .5), (x, .64, 3.2), .22, 'wood', C(OAK, .06))
    m.beam((-4.9, .64, 3.1), (-1.5, .64, 3.1), .24, 'wood', C(OAK), up=(0, 1, 0)); m.beam((-4.9, .62, 1.0), (-1.5, .62, 1.0), .2, 'wood', C(OAK), up=(0, 1, 0))
    for x in (-4.05, -2.45): window(m, x, .66, 1.3, 1.0, 1.35, bars=(1, 2), box=['#ff9a4a', '#ffe06a'] if x < -3 else None)
    m.box(-4.4, -3.6, 3.6, 4.4, 4.5, 8, 'stone', C('#a88a78')); m.box(-4.5, -3.5, 3.5, 4.5, 7.9, 8.15, 'block', C('#c4a890')); smoke(m, -4, 4, 8.3)
    # 屋外の卓、樽の山、灯りの列
    for x, y in ((-3.6, -1.6), (-1.35, -2.5)):
        m.cyl((x, y, 0), (x, y, .95), .16, .13, 'wood', C(DARK), 8); m.cyl((x, y, .92), (x, y, 1.06), .82, .82, 'wood', C(PALE), 18); [m.cyl((x + 1.15 * math.cos(q), y + 1.05 * math.sin(q), 0), (x + 1.15 * math.cos(q), y + 1.05 * math.sin(q), .6), .3, .32, 'wood', C(OAK, .1), 10) for q in (.3, 2.4, 4.4)]
        for a, b in ((-.3, -.1), (.25, .2), (.1, -.35)): m.cyl((x + a, y + b, 1.06), (x + a, y + b, 1.34), .13, .13, 'glass', C('#f0a83a'), 8); m.ball(x + a, y + b, 1.37, .13, 'foam', C('#fff6e0'), 8)
    for x, z in ((4.7, 0), (5.65, 0), (5.18, .83)): barrel(m, x, 1.0, .48, 1.2, '#8a5836', lie=True, z=z + .48)
    barrel(m, 4.4, -1.1, .46, 1.15, '#8a5836'); pot(m, -5.2, -.4, .38, plant='#ffb04a')
    P0, P1, P2 = np.array((-4.9, .2, 3.7)), np.array((-5.1, -3.2, 3.5)), np.array((cx - 1.4, -.1, 4.9)); m.beam((P1[0], P1[1], 0), tuple(P1), .13, 'wood', C(DARK))
    for a, b in ((P1, P2),):
        Q = [a + (b - a) * t - np.array((0, 0, .75 * 4 * t * (1 - t))) for t in np.linspace(0, 1, 12)]; m.tube(Q, .025, 'iron', C('#3a3030'), 5, 1)
        for i, q in enumerate(Q[1:-1]): m.ball(q[0], q[1], q[2] - .13, .13, 'lamp', C(['#ffc04a', '#ff8a4a', '#ffe07a'][i % 3]), 8)
