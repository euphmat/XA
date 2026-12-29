# 敵の絵で共通に使用する部品（毛、苔、目、牙、蔦、炎など）。いずれも、太く少なく配置して、手描きに近い見え方にする
import math
import numpy as np
from kit3 import *

def shade(v, lo, hi, cols, wave=.12, f=.35, seed=0):
    """高さ v に応じて、下から上へ cols の色を段階的に塗り分ける。境目は波打たせる"""
    t = np.clip((v[:, 2] - lo) / (hi - lo) + (noise3(v * f, seed) - .5) * wave * 2, 0, .999); return np.array([rgb(c) for c in cols])[(t * len(cols)).astype(int)]
def fur(s, k, n, where, flow=(-1, 0, -.5), L=4., w=1.3, col=None, lift=.22, bend=.3, mul=1.08, jit=.18):
    """毛の束。where(位置, 向き) は選ばれやすさ"""
    P, N, C = k.pick(n, where, s.R); f = flow(P, N) if callable(flow) else flow; s.tufts(P, N, f, L, w, np.clip(C * mul, 0, 1) if col is None else col, lift=lift, bend=bend, jit=jit)
def moss(s, k, n, where, cols=('#2f5a2c', '#4f8a34', '#86b848', '#c0dc6c'), L=2., w=1., up=.7, mat='leaf'):
    """表面に茂る苔や葉。cols は暗い色から明るい色の順で、上を向く面ほど明るくなる"""
    P, N, C = k.pick(n, where, s.R)
    if not len(P): return
    q = np.clip((N[:, 2] * .5 + .5) * .8 + s.R.uniform(-.12, .28, len(P)), 0, .999); g = np.array([rgb(c) for c in cols])[(q * len(cols)).astype(int)]; s.cards(P, N, N + s.R.randn(len(P), 3) * up, L, w, g, mat)
def eye(s, p, r, col='#ffd84a', pupil='#20101c', look=(1, 0, 0), side=-1, size=.42, flat=(1.1, .8, .8)):
    """目。side は体のどちら側か（手前は -1）"""
    s.ball(p, r, col, 'eye', 10, flat); d = unit(V3(look[0], look[1] + side * .9, look[2])) * r * .82; s.ball(np.asarray(p, float) + d, r * size, pupil, 'dark', 8)
def spikes(s, P, D, L, w, col, mat='bone', bend=0., down=(0, 0, -1)):
    """牙、爪、棘。P は根元、D は向き"""
    P = np.asarray(P, float); D = np.broadcast_to(np.asarray(D, float), P.shape); D = unit(D); n = len(P); L = np.broadcast_to(L, n)
    for p, d, l in zip(P, D, L): s.tube([p, p + d * l * .5 + np.asarray(down, float) * bend * l * .3, p + d * l + np.asarray(down, float) * bend * l], [w, w * .72, .05], col, mat, 6, 2)
def vine(s, pts, r, col='#4f7a34', leaf='#86b848', n=6, L=2.2, w=.9, seed=5):
    """葉の付いた蔦"""
    R = np.random.RandomState(seed); Q = s.tube(pts, r, col, 'leaf', 6, 5); i = R.randint(1, len(Q), n); d = R.randn(n, 3); d[:, 1] = -abs(d[:, 1]) - .4; s.cards(Q[i], d + (0, 0, .6), unit(d), L, w, leaf); return Q
def scr(s, x, z, d=0.):
    """画面から見た向き。x は右、z は上、d は手前への長さを、体の座標へ直す"""
    a = -math.radians(s.turn); return V3(x * math.cos(a) + d * math.sin(a), x * math.sin(a) - d * math.cos(a), z)
def flame(s, c, h, r, cols=('#2a6cff', '#6fc0ff', '#e8fbff'), t=0., lean=0.):
    """炎。cols は外側から内側の色。t は揺らぎの周期（0〜1）"""
    c = np.asarray(c, float)
    for j, q in enumerate(cols):
        z = 1 - j * .27; e = r * j * .5
        def pt(u, a=0, x=0): return c + scr(s, math.sin(2 * math.pi * (t + u * .55 + a)) * r * .42 * u + lean * u * u * h + x, h * z * u + r * .16 * j, e)
        s.tube([pt(0), pt(.22), pt(.5), pt(.78), pt(1)], [r * z * .74, r * z, r * z * .74, r * z * .34, .05], q, 'fire', 10, 4)
        for d in (-1, 1): s.tube([pt(.1, 0, d * r * z * .55), pt(.36, .2, d * r * z * .95), pt(.62, .3, d * r * z * .8)], [r * z * .5, r * z * .36, .05], q, 'fire', 8, 3)
def blossom(s, c, r, up, col, core='#ffd84a', n=5, mat='leaf'):
    """花"""
    up = unit(V3(*up)); a = unit(np.cross(up, (.3, .1, 1.))); b = np.cross(up, a); A = np.linspace(0, 2 * math.pi, n, endpoint=False); D = np.outer(np.cos(A), a) + np.outer(np.sin(A), b); s.cards(np.tile(np.asarray(c, float), (n, 1)), np.tile(up, (n, 1)), D + up * .35, r, r * .52, col, mat); s.ball(np.asarray(c, float) + up * r * .16, r * .30, core, 'eye', 8)
def panel(s, poly, to3, col, mat='skin', res=.4, sub=5, N=None):
    """輪郭 poly（平面の座標、滑らかにつなぐ）を持つ薄い膜。翅、翼、布、葉に使用する。to3(u, v) は立体の位置、col(u, v) は色を返す"""
    from clay import curve
    P = np.array(poly, float); Q = curve(np.concatenate([P, P[:1]]), 1., sub)[0]; lo, hi = Q.min(0), Q.max(0); U, V = np.meshgrid(np.arange(lo[0], hi[0] + res, res), np.arange(lo[1], hi[1] + res, res), indexing='ij'); cu, cv = U[:-1, :-1] + res / 2, V[:-1, :-1] + res / 2; ins = np.zeros(cu.shape, bool); A, B = Q, np.roll(Q, -1, 0)
    for (x0, y0), (x1, y1) in zip(A, B):
        if y0 != y1: ins ^= ((y0 > cv) != (y1 > cv)) & (cu < (x1 - x0) * (cv - y0) / (y1 - y0) + x0)
    g = to3(U, V); C = col(cu, cv); a, b = np.nonzero(ins); X = np.concatenate([g[a, b], g[a + 1, b], g[a + 1, b + 1], g[a, b + 1]]); n = len(a); i = np.arange(n); s.add(X, np.stack([i, i + n, i + 2 * n, i + 3 * n], 1), np.tile(C[a, b], (4, 1)), mat, **({} if N is None else dict(N=np.tile(np.asarray(N, float), (4 * n, 1))))); return Q
def plane(o, u, v, curl=None):
    """panel に渡す平面。o は原点、u と v は向き。curl(u, v) は面の外への反り"""
    o, u, v = np.asarray(o, float), np.asarray(u, float), np.asarray(v, float); w = unit(np.cross(u, v)); return lambda a, b: o + a[..., None] * u + b[..., None] * v + (0 if curl is None else curl(a, b)[..., None] * w)
def paintby(base, *layers):
    """panel の色。layers は (条件(u, v), 色) の並びで、後のものほど上に塗る"""
    def f(u, v):
        c = np.tile(np.array(rgb(base), float), u.shape + (1,))
        for cond, q in layers: c[cond(u, v)] = rgb(q)
        return c
    return f
