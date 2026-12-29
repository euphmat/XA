# 絵の制作で共通に使用する計算（色、雑音、向き）
import numpy as np
V3 = lambda *a: np.array(a, float)
def rgb(h): return tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)) if isinstance(h, str) else tuple(h)
def lin(c): c = np.asarray(c, float); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def srgb(a): a = np.clip(a, 0, None); return np.where(a <= .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055)
def mix(a, b, t): return tuple(np.array(rgb(a)) * (1 - t) + np.array(rgb(b)) * t)
def noise3(p, seed=0):
    """滑らかな3次元の雑音（0〜1）"""
    p = np.asarray(p, float); i = np.floor(p).astype(np.int64); f = p - i; f = f * f * (3 - 2 * f); o = 0
    def h(a, b, c): n = (a * 374761393 + b * 668265263 + c * 2147483647 + seed * 1442695041) & 0xffffffff; n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff; return ((n ^ (n >> 16)) & 1023) / 1023.
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): o = o + (f[..., 0] if a else 1 - f[..., 0]) * (f[..., 1] if b else 1 - f[..., 1]) * (f[..., 2] if c else 1 - f[..., 2]) * h(i[..., 0] + a, i[..., 1] + b, i[..., 2] + c)
    return o
def fbm3(p, seed=0, o=3): p = np.asarray(p, float); return sum(noise3(p * 2 ** k, seed + k) * .5 ** (k + 1) for k in range(o)) / (1 - .5 ** o)
def smooth3(t): t = np.clip(t, 0, 1); return t * t * (3 - 2 * t)
def unit(v): v = np.asarray(v, float); return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)
def rot_to(a, b):
    """向き a を b へ重ねる回転"""
    a, b = unit(a), unit(b); v = np.cross(a, b); c = a @ b
    if c < -.9999: u = unit(np.cross(a, (1, 0, 0) if abs(a[0]) < .9 else (0, 1, 0))); return 2 * np.outer(u, u) - np.eye(3)
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
