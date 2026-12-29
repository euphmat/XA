# 粘土のように滑らかにつながる体を、球と棒の組み合わせから作成する。単位は基準画素（1単位=画面の1画素、絵では2ドット）
# 座標は、x が右、y が奥、z が上。人物と敵は、足元の中央を原点とし、+x を向いた姿勢で組み立てる
import math
import numpy as np
from skimage.measure import marching_cubes
from scipy.spatial import cKDTree
from kit3 import rgb, lin, noise3, smooth3, V3, rot_to

HARD = False # True の場合、部品の色を混ぜずに塗り分ける（cel.py が設定する）
class Clay:
    """k はつなぎ目の丸み。mat は材質名（dot.py の MATS）。group を分けた部品どうしは、つながらずに重なる"""
    def __init__(s, res=.36, k=1.2): s.res, s.k, s.P, s.cuts, s.T = res, k, [], [], [np.eye(4)]
    # ---- 位置の基準 ----
    def push(s, at=(0, 0, 0), rz=0, ry=0, rx=0, sc=1):
        """以後の部品を、移動と回転（度）を加えて配置する。pop で元に戻す"""
        a, b, c = (math.radians(v) for v in (rz, ry, rx)); M = np.eye(4); Z = np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]]); Y = np.array([[math.cos(b), 0, math.sin(b)], [0, 1, 0], [-math.sin(b), 0, math.cos(b)]]); X = np.array([[1, 0, 0], [0, math.cos(c), -math.sin(c)], [0, math.sin(c), math.cos(c)]])
        M[:3, :3] = Z @ Y @ X * sc; M[:3, 3] = at; s.T.append(s.T[-1] @ M); return s
    def pop(s): s.T.pop()
    def at(s, p): return s.T[-1][:3, :3] @ np.asarray(p, float) + s.T[-1][:3, 3]
    def _sc(s): return np.cbrt(np.linalg.det(s.T[-1][:3, :3]))
    # ---- 部品 ----
    def ball(s, c, r, col, rz=0, ry=0, rx=0, k=None, mat='skin', group=0, cut=False):
        """楕円体。r は半径（1つ、または3つ）"""
        r = np.array(r if np.ndim(r) else (r,) * 3, float); s.push(c, rz, ry, rx); M = s.T.pop(); z = np.cbrt(np.linalg.det(M[:3, :3])); Q = M[:3, :3] / z; r = r * z; R_ = np.linalg.norm(Q * r, axis=1)
        def f(p): q = (p - M[:3, 3]) @ Q; a = np.linalg.norm(q / r, axis=-1); b = np.linalg.norm(q / r ** 2, axis=-1); return a * (a - 1) / np.maximum(b, 1e-6)
        s._add(f, M[:3, 3] - R_, M[:3, 3] + R_, col, k, mat, group, cut); return M[:3, 3]
    def rod(s, p, q, r0, r1, col, k=None, mat='skin', group=0, cut=False, flat=None):
        """太さの変わる棒。flat=(方向, 倍率) で、断面を平たくする"""
        z = s._sc(); p, q = s.at(p), s.at(q); r0, r1 = r0 * z, r1 * z; d = q - p; L = d @ d + 1e-9; n = None
        if flat: n = s.T[-1][:3, :3] @ np.asarray(flat[0], float); n /= np.linalg.norm(n)
        def f(x):
            v = x - p; t = np.clip(v @ d / L, 0, 1); o = v - t[..., None] * d
            if n is not None: h = o @ n; o = o + (h * (1 / flat[1] - 1))[..., None] * n
            return (np.linalg.norm(o, axis=-1) - (r0 + (r1 - r0) * t)) * (1 if n is None else min(1, flat[1] ** .5))
        m = max(r0, r1); s._add(f, np.minimum(p, q) - m, np.maximum(p, q) + m, col, k, mat, group, cut)
    def limb(s, pts, rad, col, sub=4, **o):
        """点を滑らかに通る腕、脚、尾、首。rad は各点の太さ。col は1色、または根元と先端の2色"""
        Q, R_ = curve(pts, rad, sub); n = len(Q) - 1
        for i in range(n): s.rod(Q[i], Q[i + 1], R_[i], R_[i + 1], mixc(col, i / max(1, n - 1)), **{'k': .5, **o} if i else o)
        return Q
    def box(s, c, h, col, r=.3, rz=0, ry=0, rx=0, k=None, mat='stone', group=0, cut=False):
        """角を丸めた箱。h は各方向の幅の半分"""
        s.push(c, rz, ry, rx); M = s.T.pop(); z = np.cbrt(np.linalg.det(M[:3, :3])); Q = M[:3, :3] / z; h = np.array(h, float) * z; r = r * z; R_ = np.abs(Q) @ h
        def f(p): q = np.abs((p - M[:3, 3]) @ Q) - h + r; return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
        s._add(f, M[:3, 3] - R_, M[:3, 3] + R_, col, k, mat, group, cut)
    def ring(s, c, R0, r, col, rz=0, ry=0, rx=0, k=None, mat='skin', group=0, cut=False):
        """輪。軸は z"""
        s.push(c, rz, ry, rx); M = s.T.pop(); z = np.cbrt(np.linalg.det(M[:3, :3])); Q = M[:3, :3] / z; R0, r = R0 * z, r * z; m = R0 + r
        def f(p): q = (p - M[:3, 3]) @ Q; return np.hypot(np.hypot(q[..., 0], q[..., 1]) - R0, q[..., 2]) - r
        s._add(f, M[:3, 3] - m, M[:3, 3] + m, col, k, mat, group, cut)
    def _add(s, f, lo, hi, col, k, mat, group, cut): (s.cuts if cut else s.P).append(dict(f=f, lo=np.array(lo), hi=np.array(hi), col=np.array(rgb(col) if isinstance(col, str) else col), k=(.4 if cut else s.k) if k is None else k, mat=mat, g=group))
    # ---- 面への変換 ----
    def mesh(s, bump=None, tint=None, grad=.0):
        """bump(p) は表面の凹凸（外向きの長さ）、tint(p, n, c) は色の調整。戻り値は Skin"""
        out = []
        for g in sorted({p['g'] for p in s.P}):
            P = [p for p in s.P if p['g'] == g]; m = 1.6; lo = np.min([p['lo'] for p in P], 0) - m; hi = np.max([p['hi'] for p in P], 0) + m; h = s.res; n = np.ceil((hi - lo) / h).astype(int) + 1; D = np.full(n, 9., np.float32); ax = [lo[i] + h * np.arange(n[i]) for i in range(3)]
            def region(p, e): a = np.maximum(0, np.floor((p['lo'] - e - lo) / h).astype(int)); b = np.minimum(n, np.ceil((p['hi'] + e - lo) / h).astype(int) + 1); return tuple(slice(i, j) for i, j in zip(a, b))
            for p in P:
                R_ = region(p, 1.2 + p['k'] * 1.2); X = np.stack(np.meshgrid(*(ax[i][R_[i]] for i in range(3)), indexing='ij'), -1); d = p['f'](X); a = D[R_]; k = max(p['k'], 1e-3); e = np.maximum(k - np.abs(a - d), 0) / k; D[R_] = np.minimum(a, d) - e * e * k * .25
            for p in s.cuts:
                if p['g'] != g: continue
                R_ = region(p, 1.2)
                if any(r.stop <= r.start for r in R_): continue
                X = np.stack(np.meshgrid(*(ax[i][R_[i]] for i in range(3)), indexing='ij'), -1); d = -p['f'](X); a = D[R_]; k = max(p['k'], 1e-3); e = np.maximum(k - np.abs(a - d), 0) / k; D[R_] = np.maximum(a, d) + e * e * k * .25
            if bump is not None: sh = np.abs(D) < 1.5; G = np.stack(np.meshgrid(*ax, indexing='ij'), -1)[sh]; D[sh] -= bump(G)
            v, f, nr, _ = marching_cubes(D, 0, spacing=(h,) * 3); v = v + lo; nr = -nr if (nr * (v - v.mean(0))).sum() < 0 else nr
            W = np.zeros((len(v), len(P)), np.float32)
            for i, p in enumerate(P): W[:, i] = p['f'](v)
            mi = W.argmin(1); w = np.exp(-(W - W.min(1, keepdims=True)) / np.maximum([p['k'] * .28 + .08 for p in P], .08)); w /= w.sum(1, keepdims=True); cols = np.array([p['col'] for p in P]); c = cols[mi] if HARD else w @ cols
            for p in s.cuts: # 掘り下げた面には、その部品の色を付ける
                if p['g'] == g: q = np.clip(1 - np.abs(p['f'](v)) / (h * 1.2), 0, 1)[:, None]; c = c * (1 - q) + p['col'] * q
            names = sorted({p['mat'] for p in P}); ix = np.array([names.index(p['mat']) for p in P])[mi]; out.append((v, f, nr, c, names, ix))
        return Skin(out, tint)

class Skin:
    """体の表面。毛や鱗などの部品を、表面に沿って配置できる"""
    def __init__(s, parts, tint=None):
        s.parts = []
        for v, f, nr, c, names, ix in parts:
            if tint is not None: c = tint(v, nr, c)
            s.parts.append((v, f, nr, np.clip(c, 0, 1), names, ix))
        s.V = np.concatenate([p[0] for p in s.parts]); s.N = np.concatenate([p[2] for p in s.parts]); s.C = np.concatenate([p[3] for p in s.parts])
    def pick(s, n, where=None, rng=None, front=False):
        """表面から n か所を選ぶ。where(p, n) は選ばれやすさ（0〜1）。戻り値は (位置, 向き, 色)"""
        st = getattr(s, 'stage', None); r = rng or np.random.RandomState(3); key = None
        if st is not None: # 待機の動きの間、毛や葉の位置が入れ替わらないよう、最初の枠で選んだ場所に近い点を使用する
            key = st.picks; st.picks += 1
            if key in st.memo and len(st.memo[key]) == n: i = cKDTree(s.V).query(st.memo[key])[1]; r.rand(n); return s.V[i], s.N[i], s.C[i]
        w = np.ones(len(s.V)) if where is None else np.clip(np.asarray(where(s.V, s.N), float), 0, None)
        if front: w = w * (s.N[:, 1] < .45)
        if w.sum() <= 0: return np.zeros((0, 3)), np.zeros((0, 3)), np.zeros((0, 3))
        i = np.searchsorted(np.cumsum(w / w.sum()), r.rand(n) * .999999)
        if key is not None: st.memo[key] = s.V[i]
        return s.V[i], s.N[i], s.C[i]

def curve(pts, rad, sub=4):
    P = np.array(pts, float); m = len(P); rad = np.full(m, rad, float) if np.ndim(rad) == 0 else np.array(rad, float); Q, R_ = [], []
    for i in range(m - 1):
        a, b, c, d = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, m - 1)]
        for t in np.arange(sub) / sub: Q.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)); R_.append(rad[i] + (rad[i + 1] - rad[i]) * t)
    return np.array(Q + [P[-1]]), np.array(R_ + [rad[-1]])
def mixc(col, t):
    if isinstance(col, (list,)): a = np.array([rgb(c) if isinstance(c, str) else c for c in col]); x = t * (len(a) - 1); i = min(int(x), len(a) - 2); x = round(x) if HARD else x; return tuple(a[i] + (a[i + 1] - a[i]) * (x - i))
    return col
