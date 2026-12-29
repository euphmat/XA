# 新しい敵で共通に使用する補助（傾きの計算、色の判定、縞模様、螺旋）
import math
import numpy as np
from kit3 import *

def c_at(X, z, ry, q):
    """胴の傾き ry（度）に合わせた位置。q は胴の中心 (X, 0, z) からの位置"""
    a = math.radians(ry); return V3(X + q[0] * math.cos(a) + q[2] * math.sin(a), q[1], z - q[0] * math.sin(a) + q[2] * math.cos(a))
def same(q, h):
    """色が h の頂点かどうか（tint で使用する）"""
    return (np.abs(q - np.array(rgb(h))).sum(1) < .05)[:, None]
def col(h): return np.array(rgb(h))
def joint(o, u):
    """位置 o を中心に、上下へ u（度）傾けた頭などの座標。戻り値は (前, 横, 上) を渡す関数"""
    a = math.radians(u); o = np.asarray(o, float); return lambda x, y, h: o + V3(x * math.cos(a) - h * math.sin(a), y, x * math.sin(a) + h * math.cos(a))
def coil(c, r0, r1, z0, z1, a0, turns, n=14, sy=.8):
    """とぐろの中心線"""
    return [V3(c[0] + math.cos(a) * r, c[1] + math.sin(a) * r * sy, z) for a, r, z in zip(np.linspace(a0, a0 + turns * 2 * math.pi, n), np.linspace(r0, r1, n), np.linspace(z0, z1, n))]
def along(Q):
    """中心線 Q に沿った長さを返す関数。蛇や尾の、体に直交する縞に使用する"""
    from scipy.spatial import cKDTree
    Q = np.asarray(Q, float); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]); T = unit(np.gradient(Q, axis=0)); k = cKDTree(Q)
    def f(v): i = k.query(v)[1]; return L[i] + ((v - Q[i]) * T[i]).sum(1)
    return f
def face(s, H, r, eye_='#3a5cc8', brow='#5a4a6a', mouth='#a8384c', open_=0., blink=0., w=.42, up=.02, ang=0., lash='#2a2038', shine='#ffffff'):
    """人に近い顔の目と口。H(x, y, h) は頭の座標（中心から）、r は頭の半径（前後、左右、上下）"""
    for y in (-1, 1):
        f = lambda a, h, e=0.: H(r[0] * math.cos(a) * math.sqrt(max(.05, 1 - (h / r[2]) ** 2)) + e, y * r[1] * math.sin(a) * math.sqrt(max(.05, 1 - (h / r[2]) ** 2)), h)
        a = w; h0 = r[2] * up; hh = r[2] * .26 * (1 - blink * .8); d = unit(f(a, h0) - H(0, 0, h0)); t = unit(np.cross((0, 0, 1), d)); P = lambda u, v, e: f(a, h0) + d * (e + .1) + t * u * r[1] + V3(0, 0, v)
        q = r[1] * .15; s.slab([P(-.15, hh, 0), P(-.15, -hh, 0), P(.15, -hh, 0), P(.15, hh, 0)][::1], .12, '#f8f4ff', 'glow', n=d, bevel=.05, edge=1); s.slab([P(-.11, hh * .9, .2), P(-.11, -hh, .2), P(.09, -hh, .2), P(.09, hh * .9, .2)], .12, eye_, 'glow', n=d, bevel=.05, edge=1); s.slab([P(-.18, hh * 1.35 + ang * y * 0, .3), P(-.18, hh * .75, .3), P(.18, hh * .75, .3), P(.18, hh * 1.35, .3)], .12, lash, 'glow', n=d, bevel=.05, edge=1)
        if not blink: s.slab([P(-.10, hh * .7, .4), P(-.10, hh * .1, .4), P(-.01, hh * .1, .4), P(-.01, hh * .7, .4)], .1, shine, 'glow', n=d, bevel=.05, edge=1)
    s.ball(H(r[0] * .93, 0, -r[2] * .48), r[1] * .10 + open_ * r[1] * .10, mouth, 'glow', 8, (.5, 1.3, .6 + open_ * 1.2))
