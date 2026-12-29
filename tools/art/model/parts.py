# 品物の共通部品。板、曲がる刃、葉、羽根、印など。座標は、x が画面の右、y が奥、z が上
import math
import numpy as np
from kit3 import *
from clay import curve

def flat(s, c, pts, col, mat='metal', th=.5, bevel=.0, edge=1.25, back=True):
    """中心 c の周りの輪郭 pts（x, z の並び。中心から全体が見渡せる形）を持つ、正面向きの板。bevel は縁の幅の割合"""
    c = V3(*c); P = np.array([(x, 0, z) for x, z in pts], float); m = len(P); T = np.array(rgb(col)); E = np.clip(T * edge, 0, 1); I = P * (1 - bevel); V, C, F = [], [], []
    def tri(p, k): i = len(V); V.extend(p); C.extend([k] * 3); F.append((i, i + 1, i + 2))
    f, b, o = V3(0, -th, 0), V3(0, th, 0), V3(0, 0, 0)
    for k in range(m):
        q = (k + 1) % m; tri([c + f, c + I[k] + f, c + I[q] + f], T)
        if bevel: tri([c + I[k] + f, c + P[k] + f * .4, c + P[q] + f * .4], E); tri([c + I[k] + f, c + P[q] + f * .4, c + I[q] + f], E)
        if back: tri([c + b, c + P[q] + b, c + P[k] + b], T * .7); g = f * (.4 if bevel else 1); tri([c + P[k] + g, c + P[k] + b, c + P[q] + b], T * .75); tri([c + P[k] + g, c + P[q] + b, c + P[q] + g], T * .75)
    s.add(np.array(V), np.array(F), np.array(C), mat, smooth=False)

def edge_blade(s, pts, W, th, m, sub=5, both=True, y=0, part=.36, mat=None, cols=None):
    """曲がる刃。pts は中心線 (x, z)、W は各点の幅の半分。both=False は片刃（刃は進む向きの左側）。cols は (刃, 明るい面, 暗い面, 背) の色"""
    Q, R_ = curve([(x, 0, z) for x, z in pts], W, sub); D = unit(np.gradient(Q, axis=0)); N = np.stack([-D[:, 2], 0 * D[:, 0], D[:, 0]], 1); mc, ec = np.array(rgb(m.main[1])), np.array(rgb(m.edge[1])); T = [np.array(rgb(c)) for c in cols] if cols else [ec, mc * 1.05, mc * .82, ec * .8 if both else mc * .62]; V, C, F = [], [], []; f = V3(0, -1, 0); o = V3(0, y, 0)
    K = [(1, 0), (1 - part, .75), (.05 if both else -.35, 1), (-(1 - part) if both else -.8, .75), (-1, 0)]
    for k in range(len(Q) - 1):
        for sd in (1, -1): # 表と裏
            for j in range(4):
                a, b = K[j], K[j + 1]; P = [Q[k] + N[k] * R_[k] * a[0] + f * th * a[1] * sd, Q[k] + N[k] * R_[k] * b[0] + f * th * b[1] * sd, Q[k + 1] + N[k + 1] * R_[k + 1] * b[0] + f * th * b[1] * sd, Q[k + 1] + N[k + 1] * R_[k + 1] * a[0] + f * th * a[1] * sd]; i = len(V); V += [p + o for p in P]; C += [T[j]] * 4; F.append((i, i + 1, i + 2, i + 3))
    s.add(np.array(V), np.array(F), np.clip(np.array(C), 0, 1), mat or m.main[0], smooth=False)

def crescent(s, c, R, w, m, a0=-60, a1=240, n=9, th=.9, y=0, **o):
    """三日月。a0 から a1（度）まで、中央が太い弧。色は edge_blade と同じ"""
    A = np.radians(np.linspace(a0, a1, n)); W = w * np.sin(np.linspace(.04, math.pi - .04, n)) ** .8; edge_blade(s, [(c[0] + R * math.cos(a), c[1] + R * math.sin(a)) for a in A], W, th, m, y=y, **o)

def leaf(s, c, d, L, w, col, y=-1., mat='leaf', fold=.3):
    """葉。c は根元 (x, z)、d は向き（度、0 が右、90 が上）"""
    a = math.radians(d); s.cards(np.array([(c[0], y, c[1])], float), np.array([(0, -1., .2)]), np.array([(math.cos(a), 0, math.sin(a))]), L, w, col, mat, fold=fold, tip=1.2)
def maple(s, c, r, col, y=-1.4, d=90, vein=None):
    """紅葉。r は大きさ、d は中央の葉先の向き"""
    P = []
    for k, (a, l) in enumerate(((-128, .62), (-62, .95), (0, 1.12), (62, .95), (128, .62))):
        for q, z in ((a - 24, .36), (a - 9, l * .72), (a, l), (a + 9, l * .72)): b = math.radians(d - q); P.append((math.cos(b) * r * z, math.sin(b) * r * z))
    b = math.radians(d + 180); P.append((math.cos(b) * r * .3, math.sin(b) * r * .3)); flat(s, (c[0], y, c[1]), P, col, 'leaf', .3); s.tube([(c[0], y - .4, c[1]), (c[0] + math.cos(b) * r * .9, y, c[1] + math.sin(b) * r * .9)], [.3, .22], vein or mix(col, '#40100c', .35), 'wood', 6, 2)
def star(s, c, r, col, y=-1.6, n=4, k=.32, mat='glow', d=90, th=.3):
    """光、星の印。n は先端の数、k は谷の深さ"""
    flat(s, (c[0], y, c[1]), [(math.cos(math.radians(d + i * 180 / n)) * r * (1 if i % 2 == 0 else k), math.sin(math.radians(d + i * 180 / n)) * r * (1 if i % 2 == 0 else k)) for i in range(n * 2)][::-1], col, mat, th)
def disc(s, c, r, col, y=-1., mat='metal', n=20, rim=None, th=.4):
    s.lathe([(0, th), (r * .92, th), (r, 0), (r, -th), (0, -th)], col, mat, (c[0], y, c[1]), (0, -1, 0), n)
    if rim: s.lathe([(r * .86, th), (r * .93, th * 2), (r, th), (r, 0)], rim, 'gold', (c[0], y, c[1]), (0, -1, 0), n)
def ringx(s, c, R, r, col, mat='metal', y=0, a0=0, a1=360, sub=1, n=28, taper=False):
    """正面を向いた輪、または弧"""
    A = np.radians(np.linspace(a0, a1, n)); s.tube([(c[0] + R * math.cos(a), y, c[1] + R * math.sin(a)) for a in A], list(np.sin(np.linspace(.12, math.pi - .12, n)) ** .7 * r) if taper else r, col, mat, 10, sub)
def wing(s, c, d, L, col, n=4, side=1, y=0, w=1.2, step=24, mat='leaf'):
    """羽根を扇形に並べた翼。d は最も長い羽根の向き（度）、side は広がる側"""
    for i in range(n): leaf(s, c, d - side * i * step, L * (1 - i * .16), w * (1 - i * .08), mix(col, '#7a88a8', .12 * i), y - .25 * i, mat, .18)
def flame(s, c, r, y=-1.4, cols=('#e8482c', '#ff9a30', '#fff0a0')):
    """炎。3枚を重ねる"""
    for k, (z, col) in enumerate(zip((1, .68, .36), cols)):
        P = [(0, -.9), (.62, -.62), (.78, -.1), (.5, .45), (.42, .15), (.12, 1.35), (-.3, .5), (-.48, .62), (-.78, 0), (-.62, -.6)]; flat(s, (c[0], y - k * .45, c[1] - r * .22 * k), [(x * r * z, q * r * z) for x, q in P][::-1], col, 'glow', .3)
def drop(s, c, r, col, y=-1.4, mat='gem'): s.lathe([(0, -r), (r * .72, -r * .7), (r, 0), (r * .66, r * .8), (r * .2, r * 1.6), (0, r * 2)], col, mat, (c[0], y, c[1]), n=16); s.ball((c[0] - r * .3, y - r * .85, c[1] + r * .2), r * .22, '#ffffff', 'glow', 8, (1, .5, 1.6))
def rune(s, c, r, col, kind=0, y=-1.2):
    """刻まれた文字"""
    K = (((0, -1), (0, 1)), ((0, .9), (.7, .2)), ((0, .2), (-.7, -.5))), (((-.6, -1), (-.6, 1)), ((-.6, 1), (.6, 0)), ((.6, 0), (-.6, -.5))), (((0, -1), (0, 1)), ((-.7, .6), (.7, -.2)), ((.7, .6), (-.7, -.2)))
    for a, b in K[kind % 3]: s.tube([(c[0] + a[0] * r, y, c[1] + a[1] * r), (c[0] + b[0] * r, y, c[1] + b[1] * r)], r * .2, col, 'glow', 6, 2)
def horn(s, pts, r, col, tip='#fff4dc', y=0, n=10): s.tube([(p[0], y if len(p) < 3 else p[2], p[1]) for p in pts], list(np.linspace(r, r * .12, len(pts))), [col, col, tip], 'horn', n, 4)
def chain(s, pts, r, col, mat='gold', n=None):
    Q, _ = curve([(x, 0, z) for x, z in pts], 1, 8); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]); n = n or int(L[-1] / (r * 1.7))
    for i in range(n + 1): t = L[-1] * i / n; p = [np.interp(t, L, Q[:, a]) for a in range(3)]; s.ball(p, r, col, mat, 10)
def shell(s, prof, ry=.62, col=None, mat='cloth', c=(0, 0, 0), n=28, y=0):
    """断面が楕円の回転体。衣服や胴に使用する。prof は (横の半径, 高さ, 色) の並び、ry は奥行きの割合"""
    A = np.linspace(0, 2 * math.pi, n + 1); V = np.array([(p[0] * math.cos(a) + c[0], p[0] * ry * math.sin(a) + c[1], p[1] + c[2]) for p in prof for a in A]); C = np.array([rgb(p[2] if len(p) > 2 else col) for p in prof for _ in A]); w = n + 1; F = np.array([(j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i) for j in range(len(prof) - 1) for i in range(n)])
    if prof[0][1] > prof[-1][1]: F = F[:, ::-1]
    s.add(V, F, C, mat)
def girdle(s, z, rx, ry, r, col, mat='gold', a0=180, a1=360, c=(0, 0), droop=0):
    """体の正面に沿った帯。a0 から a1 まで。droop は中央の下がり"""
    A = np.radians(np.linspace(a0, a1, 15)); s.tube([(c[0] + rx * math.cos(a), c[1] + ry * math.sin(a), z + droop * math.sin(a)) for a in A], r, col, mat, 8, 1)
def fur(s, z, rx, ry, r, cols, n=9, c=(0, 0)):
    """毛や雲のような、丸い縁取り"""
    for i, a in enumerate(np.radians(np.linspace(176, 364, n))): s.ball((c[0] + rx * math.cos(a), c[1] + ry * math.sin(a), z + (.25 if i % 2 else -.15)), r, cols[i % len(cols)], 'cloth', 10)
def scales(s, z0, rows, w, r, cols, step=1.9, y=-3.6, mat='shell', half=None):
    """重なる大きな鱗。z0 は最上段の高さ、w は間隔、half は各段の横幅の半分"""
    for k in range(rows):
        h = half[k] if half else 4; n = int(h * 2 / w) + 1; xs = [((i - (n - 1) / 2) + (.5 if k % 2 else 0)) * w for i in range(n + (k % 2 == 1))]; xs = [x if k % 2 == 0 else x - w for x in xs]
        for x in xs:
            if abs(x) <= h: flat(s, (x, y + abs(x) * .12 + k * .12, z0 - k * step), [(-r, r * .7), (-r, -.1 * r), (-r * .6, -r * .85), (0, -r * 1.15), (r * .6, -r * .85), (r, -.1 * r), (r, r * .7)], cols[(k + round(x / w * 2)) % len(cols)], mat, .35, .16, 1.3, back=False)
