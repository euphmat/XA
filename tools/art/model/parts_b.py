# 地下11階以降の敵で共通に使用する部品（傾き、皮膜の翼、羽根の翼、馬の体、長い衣、砂や岩の足場など）
import math
import numpy as np
from kit3 import *
from clay import Clay, curve
from parts import *

def c_at(X, z, ry, q):
    """胴の傾き ry（度）に合わせた位置。q は胴を基準とした座標"""
    a = math.radians(ry); return V3(X + q[0] * math.cos(a) + q[2] * math.sin(a), q[1], z - q[0] * math.sin(a) + q[2] * math.cos(a))
def same(q, h):
    """地の色が h である点"""
    return (np.abs(q - np.array(rgb(h))).sum(1) < .05)[:, None]
def frame(y, lift, back):
    """翼の平面の向き。y は左右、lift は持ち上げる角度、back は後ろへ引く角度（度）。戻り値は (外側の向き, 上の向き)"""
    a, b = math.radians(lift), math.radians(back); return V3(-math.sin(b) * math.cos(a), y * math.cos(b) * math.cos(a), math.sin(a)), V3(math.sin(b) * math.sin(a) * .6 - .08, -y * math.sin(a) * math.cos(b), math.cos(a))
def batwing(s, o, y, lift, back, k, mem, bone, edge, res=.4, r=1.1, spots=()):
    """皮膜の翼。k は大きさの倍率。mem は膜、bone は骨、edge は縁の色"""
    U, V = frame(y, lift, back); o = np.asarray(o, float); f = scr(s, 0, 0, 1); at = lambda u, v, e=.0: o + (U * u + V * v) * k + f * e
    arm = [(0, 0), (6, 6.4), (11.4, 11.6)]; tips = [(25, 10.6), (23.4, -1), (16.4, -7.6), (7.4, -8.6)]; gap = [(20.8, 3.2), (17.2, -2), (10.4, -4.4), (3.4, -4.4)]
    P = [(0, 1.4), (6, 7), (11.4, 12.4), (18.6, 12.4)]
    for a, b in zip(tips, gap): P += [a, b]
    P += [(0, -5)]; w = np.array(arm[2])
    def far(u, v): return np.hypot(u - w[0], v - w[1])
    L = [(lambda u, v: (far(u, v) > 11.6 + np.sin(np.arctan2(v - w[1], u - w[0]) * 9) * .8), edge)] + [(lambda u, v, a=a, b=b, q=q: np.hypot(u - a, v - b) < q, c) for a, b, q, c in spots]
    col = paintby(mem, *L); g = lambda u, v: at(u[..., None], v[..., None]) - np.cross(U, V) * (.010 * (u - 8) ** 2)[..., None] * k * y
    panel(s, P, g, col, 'skin', res=res / k if k > 1 else res, sub=3)
    s.tube([at(*q, .5) for q in arm], [r * 1.25, r * 1.1, r], bone, 'skin', 8, 4)
    for a in tips: m = (w + np.array(a)) / 2 + np.array((a[1] - w[1], w[0] - a[0])) * -.10; s.tube([at(*w, .5), at(*m, .5), at(*a, .3)], [r * .8, r * .62, .15], bone, 'skin', 7, 4)
    s.tube([at(*w, .5), at(w[0] + .4, w[1] + 2.4, 1), at(w[0] + 2.2, w[1] + 4.2, 1)], [r * .8, r * .55, .1], '#ffe8c0', 'bone', 6, 3)
def featherwing(s, o, y, lift, back, k, cols, rim=None, res=.4, sweep=0.):
    """羽根の翼。cols は風切羽、その溝、中段、上段、付け根の5色。rim を指定すると、先端の縁を塗る"""
    U, V = frame(y, lift, back); a = math.radians(sweep); U, V = U * math.cos(a) + V * math.sin(a), V * math.cos(a) - U * math.sin(a)
    P = [(0, 3.4), (5, 7.2), (12, 9.6), (19, 9.4), (25, 6.4), (28.6, 1.6), (25.4, 1.2), (27.4, -4.2), (23.4, -3.6), (24, -9), (19.8, -7.8), (19, -12.6), (15.4, -10.4), (13.2, -14.4), (10.4, -11), (7.4, -13.4), (5, -9.4), (0, -9)]
    rib = lambda u, v: (np.abs((u + v * .3) % 3.8 - 1.9) < .30) & (v < 1.4); up = lambda u: .9 * np.sin(np.clip(u / 28, 0, 1) * math.pi)
    L = [(rib, cols[1])]
    if rim: L.append((lambda u, v: (np.hypot(u - 8, (v - 6) * 1.24) > 20.4), rim))
    L += [(lambda u, v: v > -2.6 + up(u) * 2 + np.abs((u % 3.8) - 1.9) * .8, cols[2]), (lambda u, v: v > 1.8 + up(u) * 2 + np.abs((u % 3.2) - 1.6) * .9, cols[3]), (lambda u, v: v > 5.2 + up(u) * 1.6 + np.abs((u % 2.8) - 1.4) * .8, cols[4])]
    n = np.cross(U, V) * y; o = np.asarray(o, float); g = lambda u, v: o + (U * u[..., None] + V * v[..., None]) * k - n * (.007 * u * u)[..., None] * k
    panel(s, P, g, paintby(cols[0], *L), 'skin', res=res / max(k, 1), sub=2)
def horse(c, p, X, z, wh, md, dk, hf, k=1., neck=1., head=(0, 0), lean=0.):
    """馬の体。k は大きさ。戻り値は (頭の位置, 鼻先の位置, 頭の座標から位置を求める関数, 首の点)"""
    B = p.b * .6 * k; W = lambda x, y, h: V3(X + x * k, y * k, z + h * k); c.ball(W(9, 0, .6), np.array((10, 7.4, 9.6)) * k, wh); c.ball(W(-3, 0, 0), np.array((12, 6.8, 8)) * k, wh); c.ball(W(-14, 0, .8), np.array((9.4, 7.4, 9)) * k, wh)
    dn = p.wind * 8 + p.hit * 9; hd = W(25 + p.hit * 3 + head[0], 0, 23 + head[1] - dn) + (0, 0, B); N = [W(11, 0, 4), W(16, 0, 13 - dn * .2), W(20 + p.hit * 2, 0, 19 - dn * .7), hd - (1.6 * k, 0, 1 * k)]; c.limb(N, np.array([8.4, 6.6, 5, 4.2]) * k * neck, wh)
    a = math.radians(-32 - dn * 1.4); H = lambda x, y, h: hd + V3(x * math.cos(a) - h * math.sin(a), y, x * math.sin(a) + h * math.cos(a)) * k; c.ball(hd, np.array((4.8, 3.9, 4.6)) * k, wh); c.rod(H(1, 0, -.4), H(10.4, 0, -.4), 3.7 * k, 2.4 * k, wh, k=1.4 * k); c.ball(H(11.4, 0, -.7), np.array((2.2, 2.3, 2.1)) * k, md, k=.6)
    j = p.hit * 1.6; c.rod(H(2, 0, -2.8), H(9.4, 0, -2.6 - j), 2.2 * k, 1.5 * k, wh, k=.5)
    for y in (-1, 1):
        c.rod(H(-2.6, y * 2.2, 3), H(-4.2 - p.wind * 3, y * 3, 8.4 - p.wind * 2), 1.5 * k, .3 * k, wh, k=.5 * k)
        st = p.hit * 9 * (1 if y < 0 else .3); lf = p.hit * 7 * (y < 0) + p.wind * 3 * (y < 0); f = 12 + y * 2; G = lambda x, h: V3(X + x * k, y * 5.8 * k, h * k); c.limb([W(f - 1, y * 4.6, -4), W(f + 1 + st * .6, y * 5.2, -13 + lf * .5), G(f + st * .8 - .4, 12 + lf), G(f + st + .2, 5.4 + lf), G(f + st + 1.2, 3 + lf)], np.array([5.6, 3, 1.75, 1.6, 1.8]) * k, [wh, md, dk]); c.rod(G(f + st + 1.4, 3.2 + lf), G(f + st + 2.4, 1 + lf), 1.9 * k, 2.6 * k, hf, k=.3, group=1)
        r = -16 - y * 2; c.limb([W(r, y * 4.4, -2), W(r + 3.4, y * 5.2, -11), G(r - 5, 14), G(r - 3, 5.6), G(r - 2, 3)], np.array([7.4, 4.4, 2, 1.6, 1.8]) * k, [wh, md, dk]); c.rod(G(r - 1.8, 3.2), G(r - .8, 1), 1.9 * k, 2.6 * k, hf, k=.3, group=1)
    return hd, H(12, 0, -2), H, N
def gown(s, prof, folds, col, mat='cloth', c=(0, 0, 0), lean=(0, 0), ry=.9, n=48, hem=None, amp=.10, ph=0., tint=None):
    """裾の広がる衣。prof は (半径, 高さ) の並びで、下から上の順。folds は襞の数、lean は上端のずれ、hem(角度) は裾の高さの変化"""
    prof = np.array(prof, float); A = np.linspace(0, 2 * math.pi, n + 1); Q, _ = curve(prof, 1., 5); h0, h1 = Q[0, 1], Q[-1, 1]; V, C = [], []; base = np.array(rgb(col))
    for r, h in Q:
        t = (h - h0) / (h1 - h0 + 1e-6); w = 1 + amp * (1 - t) ** .8 * np.sin(A * folds + ph); d = np.zeros(n + 1) if hem is None else hem(A) * (1 - t) ** 3
        V.append(np.stack([c[0] + np.cos(A) * r * w + lean[0] * t, c[1] + np.sin(A) * r * ry * w + lean[1] * t, c[2] + h + d], 1)); C.append(np.tile(base, (n + 1, 1)) if tint is None else tint(A, np.full(n + 1, t), base))
    V, C = np.concatenate(V), np.concatenate(C); w = n + 1; F = np.array([(j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i) for j in range(len(Q) - 1) for i in range(n)]); s.add(V, F, np.clip(C, 0, 1), mat)
def rocks(s, P, cols, seed=3, mat='stone', flat=.7):
    """角のある岩。P は (x, y, z, 大きさ) の並び"""
    R = np.random.RandomState(seed)
    for i, (x, y, z, r) in enumerate(P):
        c = Clay(max(.3, r * .09), .2); c.box((x, y, z), (r, r * .86, r * flat), cols[i % len(cols)], r=r * .24, rz=R.uniform(0, 90), rx=R.uniform(-22, 22), ry=R.uniform(-22, 22), mat=mat); c.box((x + R.uniform(-.4, .4) * r, y, z + r * .2), (r * .7, r * .7, r * flat), cols[(i + 1) % len(cols)], r=r * .2, rz=R.uniform(0, 90), rx=R.uniform(-30, 30), mat=mat); s.clay(c)
def glint(s, p, r, col='#ffffff'):
    """小さな光の粒"""
    s.ball(p, r, col, 'glow', 8)
def zoom(s, first, o, k):
    """first 番目以降に加えた部品を、点 o を基準に k 倍する。戻り値は、同じ変換を位置に適用する関数"""
    import bpy
    t = math.radians(s.turn); T = np.array([[math.cos(t), -math.sin(t), 0], [math.sin(t), math.cos(t), 0], [0, 0, 1]]); o = np.asarray(o, float); d = T @ (o * (1 - k))
    for b in [b for b in bpy.context.scene.objects if b.type == 'MESH'][first:]: b.scale = tuple(np.array(b.scale) * k); b.location = tuple(np.array(b.location) * k + d)
    return lambda q: o + (np.asarray(q, float) - o) * k
def count(s):
    """これまでに加えた部品の数。zoom の first に使用する"""
    import bpy
    return len([b for b in bpy.context.scene.objects if b.type == 'MESH'])
def turned(hd, yaw, k=1., pitch=0.):
    """頭の座標から位置を求める関数。x は顔の正面、y は横、z は上"""
    a, b = math.radians(yaw), math.radians(pitch); F, S, U = V3(math.cos(a) * math.cos(b), math.sin(a) * math.cos(b), -math.sin(b)), V3(-math.sin(a), math.cos(a), 0), V3(math.cos(a) * math.sin(b), math.sin(a) * math.sin(b), math.cos(b)); hd = np.asarray(hd, float); return lambda x, y, h: hd + (F * x + S * y + U * h) * k
def face(s, H, sk, iris, line='#3a1428', mouth='#c03c48', shut=False, brow=None, white=None, open_=0.):
    """人の顔。H は turned で得た関数。shut は目を閉じるか、open_ は口の開き"""
    c = Clay(.4, 1.4); c.ball(H(0, 0, .6), 6.8, sk, mat='face'); c.ball(H(2.2, 0, -3.4), 4.4, sk, mat='face', k=2.2); [c.ball(H(0, y * 6.8, -1), (1.3, 1.1, 1.8), sk, mat='face', k=.4) for y in (-1, 1)]; s.clay(c)
    ax = [H(*q) - H(0, 0, 0) for q in ((1, 0, 0), (0, 1, 0), (0, 0, 1))]
    def spot(x, y, h, ry, rz, col, m='dark', d=.5): # 顔の面に沿った楕円
        a = np.linspace(0, 2 * math.pi, 13)[:-1]; o = H(x, y, h); n = unit(o - H(-1, 0, h)); u = unit(np.cross(ax[2], n)); P = np.array([o + n * d] + [o + u * ry * math.cos(b) + ax[2] * rz * math.sin(b) + n * d * .6 for b in a]); s.add(P, np.array([(0, i + 1, (i + 1) % 12 + 1) for i in range(12)]), col, m)
    for y in (-1, 1):
        if shut: s.tube([H(6.4, y * 1.4, -.4), H(6.3, y * 2.7, -1.2), H(5.4, y * 4.2, -.3)], [.42, .5, .4], line, 'dark', 5, 3)
        else:
            spot(6.1, y * 2.8, .1, 1.62, 2.1, line); spot(6.1, y * 2.72, -.35, 1.18, 1.62, white or iris, 'eye', .8); spot(6.1, y * 2.72, -.2, .66, 1.05, mix(iris, '#1a0a20', .62), 'dark', 1.); spot(6.1, y * 2.72 - .35, .72, .46, .5, '#ffffff', 'eye', 1.3)
        s.tube([H(6.3, y * 1.4, 3.2), H(6, y * 3, 3.5), H(5, y * 4.4, 3)], [.36, .4, .2], brow or line, 'dark', 5, 3)
    spot(6.5, 0, -4.2 - open_ * .3, .8, .42 + open_, mouth, 'dark', .7)
def locks(s, H, cols, back=24., side=9., bang=3.2, n=9, sway=0., spread=5., r=1.):
    """髪。cols は (影, 地, 明)。back は後ろ髪、side は横髪、bang は前髪の長さ"""
    sw = lambda i: math.sin(sway * 2 * math.pi + i * .7); top = (-1, 0, 7.4); pal = [cols[1], cols[0], cols[1], cols[2]]
    for i, a in enumerate(np.linspace(-1.75, 1.75, n)): # 後ろ髪
        q = math.pi - a; x, y = math.cos(q), math.sin(q); w = sw(i) * .9; s.tube([H(*top), H(x * 5.4 - .4, y * 5.8, 6), H(x * 7 - .6, y * 7.4, 0), H(x * (7 + spread * .5) - 1 + w * .5, y * (7 + spread * .6), -back * .5), H(x * (7 + spread) - 1 + w, y * (6.4 + spread), -back + 3 * abs(a))], [2.2, 3 * r, 3.2 * r, 2.8 * r, .3], [cols[1], pal[i % 4], pal[(i + 1) % 4], pal[i % 4]], 'hair', 8, 5)
    for y in (-1, 1): # 横髪
        for j, (x, L) in enumerate(((3.4, 1.), (.8, 1.3))): w = sw(j + y) * .7; s.tube([H(*top), H(x + .6, y * 5.8, 5.6), H(x + 1, y * 7.4, 0), H(x + .8 + w * .4, y * 7.9, -side * L * .6), H(x + w, y * 7, -side * L)], [2, 2.4 * r, 2.1 * r, 1.7 * r, .25], [cols[1], cols[2] if j else cols[1], cols[1]], 'hair', 8, 5)
    for i, y in enumerate(np.linspace(-4.8, 4.8, 6)): # 前髪
        L = bang + (1.2 if i in (0, 5) else -.4 * (i % 2)); s.tube([H(*top), H(4.4, y * .72, 7.2), H(6.8 - abs(y) * .16, y * 1.04, 4.8), H(7.1 - abs(y) * .30, y * 1.1 + .5, 4.6 - L)], [2, 2.3 * r, 1.8 * r, .25], [cols[1], cols[2] if i in (2, 4) else cols[1], cols[0] if i % 2 else cols[1]], 'hair', 8, 4)
def moon(s, c, U, V, R, d=.45, r=.85, col='#ffe48a', edge='#fff8d8', mat='gold', th=.9, res=.4):
    """三日月。U は最も厚い側の向き。d と r は、内側の円のずれと半径（R に対する比）"""
    t = math.acos(np.clip((r * r - 1 - d * d) / (2 * d), -1, 1)); a = np.linspace(-t, t, 22); O = [(math.cos(q) * R, math.sin(q) * R) for q in a]; b = math.atan2(math.sin(t), math.cos(t) + d); I = [((math.cos(q) * r - d) * R, math.sin(q) * r * R) for q in np.linspace(b, -b, 18)][1:-1]; n = unit(np.cross(U, V)); c = np.asarray(c, float)
    f = paintby(col, (lambda u, v: np.hypot(u, v) > R * .86, edge))
    for k in (-1, 1): panel(s, O + I, plane(c + n * k * th / 2, unit(U), unit(V)), f, mat, res=res, sub=1)
def cowl(c, H, r, col, inner='#141028', peak=(-5, 0, 6), g=0, opening=(.62, .66, .74)):
    """頭巾。H は turned で得た関数。中は暗く、顔は見えない"""
    c.ball(H(-.6, 0, .4), r, col, mat='cloth', group=g); c.rod(H(-1.4, 0, r * .4), H(-1.4 + peak[0], peak[1], r * .4 + peak[2]), r * .72, r * .16, col, mat='cloth', group=g, k=r * .3); c.rod(H(0, 0, -r * .5), H(-1, 0, -r * 1.2), r * .82, r * 1.02, col, mat='cloth', group=g, k=r * .3)
    c.ball(H(r * .72, 0, -r * .08), (r * opening[0], r * opening[1], r * opening[2]), inner, cut=True, group=g, k=.3)
def striped(cols, w, edge=None, trim=None, base2=None, folds=0):
    """gown の tint。正面（A = 0）に cols の帯、裾に trim を付ける"""
    def f(A, t, b):
        a = np.abs((A + math.pi) % (2 * math.pi) - math.pi); c = np.tile(b, (len(A), 1)) if np.ndim(b) == 1 else b
        if base2: c = np.where((np.sin(A * folds) < -.3)[:, None], np.array(rgb(base2)), c)
        if trim: c = np.where((t < .16)[:, None], np.array(rgb(trim)), c)
        if edge: c = np.where((a < w * 1.34)[:, None], np.array(rgb(edge)), c)
        return np.where((a < w)[:, None], np.array(rgb(cols)), c)
    return f
