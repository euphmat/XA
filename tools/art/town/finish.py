# 描画した素材（EXR）に、空、霧、光の筋、にじみを加え、限定色のドット絵に変換する
# 例: python finish.py 素材.exr 出力先.png town
import sys, json
import numpy as np, OpenEXR
from PIL import Image
from scipy import ndimage as nd
from scipy.cluster.vq import kmeans2
W, H = 640, 800
hx = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float) / 255
def srgb(a): a = np.clip(a, 0, None); return np.where(a <= .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055)
def linear(a): return np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
def vnoise(x, y, seed=0):
    x0, y0 = np.floor(x), np.floor(y); fx, fy = x - x0, y - y0; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy)
    def h(i, j): n = (i.astype(np.int64) * 374761393 + j.astype(np.int64) * 668265263 + seed * 1442695041) & 0xffffffff; n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff; return ((n ^ (n >> 16)) & 1023) / 1023.
    return (h(x0, y0) * (1 - fx) + h(x0 + 1, y0) * fx) * (1 - fy) + (h(x0, y0 + 1) * (1 - fx) + h(x0 + 1, y0 + 1) * fx) * fy
def fbm(x, y, seed=0, o=4): return sum(vnoise(x * 2 ** k, y * 2 ** k, seed + k) * .5 ** (k + 1) for k in range(o)) / (1 - .5 ** o)
def ramp(v, stops):
    v = np.clip(v, 0, 1); p = [a for a, _ in stops]; c = np.array([hx(b) for _, b in stops]); return np.stack([np.interp(v, p, c[:, k]) for k in range(3)], -1)
def over(o, c, a): return o * (1 - a[..., None]) + c * a[..., None]

def load(path):
    P = {q.name().split('.')[-1]: q.channels for q in OpenEXR.File(path).parts}; get = lambda n: list(P[n].values())
    c = get('Combined')[0].pixels.astype(float); z = get('Depth')[0].pixels.astype(float); pos = np.stack([q.pixels for q in get('Position')], -1); ix = np.rint(get('Object Index')[0].pixels).astype(int); k = max(1, c.shape[1] // W)
    box = lambda a: a[:H * k, :W * k].reshape(H, k, W, k, -1).mean((1, 3)); mid = lambda a: a[k // 2::k, k // 2::k]
    return box(c), mid(z), mid(pos), mid(ix)

SKY = dict(
    day=dict(g=[(0, '#2f86b8'), (.4, '#58b0cc'), (.7, '#93d4cc'), (.88, '#dcecc4'), (1, '#ffe8bc')], c=['#7fb4c8', '#c4dcd0', '#fff6dc'], sun='#ffe0a0', far=(('#a4d0c4', '#cfe2c0'), ('#74b0a4', '#a8caa4'), ('#478c80', '#7cb488')), mist='#fff2d4', haze=('#d0ecd0', '#8fd0c8'), ray='#fff0b0', low='#f0fbe0', cut=.64),
    dusk=dict(g=[(0, '#23306e'), (.35, '#3c569c'), (.6, '#7c80b8'), (.8, '#dc9cac'), (.92, '#ffc09a'), (1, '#ffdca8')], c=['#5a62a0', '#b484ac', '#ffd0b0'], sun='#ffb070', far=(('#a87cac', '#d8a0a8'), ('#6c6aa4', '#a884ac'), ('#3c5488', '#6c7ca4')), mist='#ffc8b4', haze=('#c8a0c4', '#7c88c8'), ray='#ffd090', low='#ffd0c8', cut=.63))
def sky(q):
    """空、雲、遠くの樹海"""
    Y, X = np.mgrid[0:H, 0:W].astype(float); o = ramp(Y / 350, q['g'])
    if q is SKY['dusk']:
        r = np.random.RandomState(3); st = np.zeros((H, W))
        for _ in range(150): st[int(r.rand() ** 1.6 * 230), r.randint(W)] = r.uniform(.25, .9)
        o = over(o, np.broadcast_to(hx('#fff4e0'), o.shape), st)
    for s, y0, h, sc, a in ((3, 150, 70, 92, .95), (9, 240, 46, 70, .85), (15, 60, 70, 120, .9)): # 積雲
        n = fbm(X / sc, (Y - y0) / (sc * .52), s, 5) + .34 * np.exp(-((Y - y0) / h) ** 2) - .30 * np.clip((Y - y0) / h, 0, 2); m = np.clip((n - q['cut']) / .05, 0, 1); up = fbm(X / sc - .06, (Y - y0 - 9) / (sc * .52), s, 5); L = np.clip(.55 + (n - up) * 3.4 - (Y - y0) / h * .25, 0, 1); o = over(o, ramp(L, [(0, q['c'][0]), (.45, q['c'][1]), (.85, q['c'][2])]), m * a)
    sun = np.exp(-(np.hypot((X - 60) / 1.5, Y - 270) / 100) ** 2); o = o + sun[..., None] * hx(q['sun']) * .22
    for k, (y0, amp, sc) in enumerate(((292, 30, 62), (312, 26, 42), (334, 22, 30))): # 樹海の樹冠。所々に突き出た大樹
        c0, c1 = q['far'][k]; t = y0 - amp * fbm(X / sc, X * 0, 30 + k, 3) - 7 * np.abs(np.sin(X / (sc * .24) + 5 * vnoise(X / 40, X * 0, 60 + k))); m = np.clip(Y - t, 0, 1); n = fbm(X / 9, Y / 7, 40 + k); o = over(o, ramp(n * .7 + .5 * np.clip(1 - (Y - t) / 26, 0, 1), [(.2, c0), (1, c1)]), m); o = over(o, np.broadcast_to(hx(q['mist']), o.shape), .34 * np.clip((Y - t) / 40, 0, 1) * (Y > t))
    return o

def lab(c): # OKLab
    l = np.cbrt(np.clip(linear(c), 0, None) @ np.array([[.4122, .2119, .0883], [.5363, .6807, .2817], [.0514, .1074, .6300]])); return l @ np.array([[.2105, 1.9780, .0259], [.7936, -2.4286, .7828], [-.0041, .4506, -.8087]])
def quantize(o, n, seed=1):
    """見た目の差が均等になる色空間で、色数を減らす"""
    rng = np.random.default_rng(seed); q = lab(o).reshape(-1, 3) * (1, 1.6, 1.6); c, _ = kmeans2(q[rng.choice(len(q), 60000, False)], n, 18, minit='++', seed=seed); from scipy.spatial import cKDTree
    i = cKDTree(c).query(q)[1]; cnt = np.bincount(i, minlength=n)[:, None]; pal = np.stack([np.bincount(i, linear(o).reshape(-1, 3)[:, k], n) for k in range(3)], 1) / np.maximum(cnt, 1); pal = srgb(pal); im = Image.fromarray(i.reshape(o.shape[:2]).astype(np.uint8), 'P'); im.putpalette((np.clip(pal, 0, 1) * 255).round().astype(np.uint8).tobytes()); return im

def lines(o, z, ix, a=.42):
    """手前の部品との境目を暗くし、輪郭を引き締める"""
    e = np.zeros(z.shape); up = np.zeros(z.shape)
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): q = np.roll(z, (dy, dx), (0, 1)); e = np.maximum(e, np.clip((z - q - .55) / 1.2, 0, 1) * (q < 1e4)); 
    return o * (1 - a * e[..., None] * (z < 1e4)[..., None])
def bloom(o, thr, gains):
    l = np.clip(o - thr, 0, None); return o + sum(nd.gaussian_filter(l, (s, s, 0)) * g for s, g in gains)

def town(src, mood='dusk'):
    q = SKY[mood]
    c, z, pos, ix = load(src); a = np.clip(c[..., 3], 0, 1); Y, X = np.mgrid[0:H, 0:W].astype(float); o = srgb(np.clip(c[..., :3] / np.maximum(a, 1e-3)[..., None], 0, 1.6)); z = np.where(a > .5, z, 1e5)
    o = np.where((ix == 7)[..., None], o * (.70, .86, .92), o); o = lines(o, z, ix); d = np.where(z < 1e4, z, 0)
    f = np.clip(1 - np.exp(-np.clip(d - 66, 0, 99) / 62), 0, .8) * np.clip(1.15 - (pos[..., 2] - 6) / 26, .15, 1); f = np.where((ix == 1) | (ix == 2) | (ix == 4), f * .25, f); o = over(o, ramp((pos[..., 2]) / 30, list(enumerate(q['haze']))), f)
    # 谷間の霧
    m = np.exp(-((pos[..., 2] - 5.2) / 2.2) ** 2) * np.clip((d - 71) / 10, 0, 1) * (.35 + .65 * fbm(X / 60, Y / 14, 77)); o = over(o, np.broadcast_to(hx(q['low']), o.shape), m * .5 * (ix != 1)); o = over(sky(q), o, a)
    # 木洩れ日の筋
    u = X + (Y - 60) * -.52; r = np.clip((fbm(u / 34, u * 0 + 3, 90, 3) - .50) * 5, 0, 1) * np.clip((Y - 90) / 120, 0, 1) * np.clip((640 - Y) / 330, 0, 1); o = o + r[..., None] * hx(q['ray']) * .16
    o = bloom(o, .86, ((3, .5), (11, .35))); g = o.mean(-1, keepdims=True); o = g + (o - g) * 1.10; o = np.clip(o, 0, 1); o = o * (1 - .10 * (1 - o)); o = o + (1 - o) ** 3 * np.array([.015, .02, .05]) # 影に青みを加える
    return quantize(np.clip(o, 0, 1), 200), ix

def room(src, tint='#ffd9a0'):
    c, z, pos, ix = load(src); Y, X = np.mgrid[0:H, 0:W].astype(float); o = srgb(np.clip(c[..., :3], 0, 1.6)); o = lines(o, z, ix, .34)
    u = X + (Y - 200) * .42; r = np.clip((fbm(u / 30, u * 0 + 3, 12, 3) - .46) * 4, 0, 1) * np.exp(-((u - 320) / 90) ** 2) * np.clip((Y - 170) / 90, 0, 1) * np.clip((660 - Y) / 260, 0, 1); o = o + r[..., None] * hx(tint) * .13 # 窓から射す光
    o = bloom(o, .84, ((3, .5), (12, .4))); g = o.mean(-1, keepdims=True); o = np.clip(g + (o - g) * 1.06, 0, 1); o = o + (1 - o) ** 3 * np.array([.02, .02, .05]); v = np.clip(np.hypot((X - 320) / 420, (Y - 430) / 520), 0, 1.3); o = o * (1.04 - .26 * v ** 2)[..., None]
    return quantize(np.clip(o, 0, 1), 160), ix

if __name__ == '__main__':
    im, ix = globals()[sys.argv[3]](sys.argv[1], *sys.argv[4:]); im.save(sys.argv[2], optimize=True); np.save(sys.argv[2] + '.ix.npy', ix.astype(np.uint8)); print(im.size, len(im.getcolors()))
