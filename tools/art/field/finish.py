# 描画した素材（EXR）に、霧、光の筋、奥と手前のぼかし、にじみを加え、限定色のドット絵に変換する。例: python finish.py a1 素材.exr 出力先.png
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../town'))
import finish as T
from finish import *
W, H = T.W, T.H = 640, 600
# fog=(近くの色, 遠くの色, 始まる距離, 濃くなる距離), glow=(色, x, y, 広がり, 強さ), ray=(色, 強さ, 傾き), top=(上端を暗くする色, 強さ), sat=鮮やかさ
def moon(cx, cy, r, c0='#0a1038', c1='#5468c4'):
    """星空と満月"""
    def f(X, Y, o):
        o = ramp(Y / 380, [(0, c0), (.55, '#24307c'), (1, c1)]); q = np.random.RandomState(4); st = np.zeros(X.shape)
        for _ in range(420): x, y = q.randint(W), q.randint(H); st[y, x] = q.uniform(.2, 1)
        for _ in range(16): x, y = q.randint(4, W - 4), q.randint(4, 330); st[y - 2:y + 3, x] = np.maximum(st[y - 2:y + 3, x], [.3, .6, 1, .6, .3]); st[y, x - 2:x + 3] = np.maximum(st[y, x - 2:x + 3], [.3, .6, 1, .6, .3])
        o = over(o, np.broadcast_to(hx('#eaf2ff'), o.shape), st); n = np.clip((fbm(X / 110, Y / 34, 5, 5) - .52) * 3.4, 0, 1); d = np.hypot(X - cx, Y - cy); o = o + np.exp(-((d - r).clip(0) / 60))[..., None] * hx('#6c84e0') * .5; e = fbm(X / 34, Y / 34, 8, 4); disc = ramp(np.clip(e * 1.3 - .1 + (cx - X + cy - Y) / r * .10, 0, 1), [(.25, '#a8bcec'), (.5, '#dce8ff'), (.8, '#ffffff')]); o = over(o, disc, np.clip(r - d, 0, 1)); return over(o, np.broadcast_to(hx('#8c9ce4'), o.shape), n * .42)
    return f
MOOD = dict(
    a1=dict(fog=('#3f7c62', '#cfe8a4', 26, 60), glow=('#fff0b0', 330, 290, 130, .34), ray=('#fff4b0', .30, -.40), top=('#0a1c1c', .55), sat=1.10, low='#b8e8b4'),
    a2=dict(fog=('#4a8c98', '#dcf6ee', 24, 52), glow=('#e8fff4', 320, 290, 150, .26), ray=('#d8fff8', .20, -.32), top=('#0a1e2a', .55), sat=1.10, low='#d8f4f0', mist=.6),
    a3=dict(fog=('#7c3420', '#ffc878', 26, 70), glow=('#ffdc90', 330, 290, 130, .34), ray=('#ffce80', .26, -.36), top=('#1c0c14', .5), sat=1.06, low='#ffc080', mist=.3),
    a4=dict(fog=('#222c70', '#7488d8', 28, 95), glow=('#a8c0ff', 320, 190, 170, .22), ray=('#a8c4ff', .20, -.30), top=('#060a24', .45), sat=.92, low='#8ca4ec', mist=.5, sky=moon(320, 200, 104)),
    a5=dict(fog=('#c8a45c', '#fff0c0', 34, 110), glow=('#fff4c8', 320, 260, 150, .20), ray=('#fff0b8', .26, -.38), top=('#3a2a10', .42), sat=1.08, low='#fff0c0', mist=.35),
    b1=dict(fog=('#3f7c62', '#d8f0a8', 30, 80), glow=('#fff4b8', 320, 200, 170, .30), ray=('#fff4b0', .34, -.22), top=('#0a1c1c', .5), sat=1.10, low='#b8e8b4'),
    b2=dict(fog=('#4a8c98', '#dcf6ee', 30, 90), glow=('#e8fff4', 380, 210, 190, .22), ray=('#d8fff8', .24, -.32), top=('#0a1e2a', .5), sat=1.10, low='#d8f4f0', mist=.7),
    b3=dict(fog=('#5c2818', '#ffb45c', 34, 130), glow=('#ffc468', 320, 230, 150, .30), ray=('#ffce80', .14, -.30), top=('#1c0c14', .5), sat=1.06, low='#ffb070', mist=.25),
    b4=dict(fog=('#222c70', '#7488d8', 30, 120), glow=('#a8c0ff', 320, 226, 170, .22), ray=('#a8c4ff', .18, -.26), top=('#060a24', .45), sat=.92, low='#8ca4ec', mist=.5, sky=moon(320, 226, 92)),
    b5=dict(fog=('#c8a050', '#fff0b4', 36, 170), glow=('#ffe08c', 320, 200, 150, .26), ray=('#fff0b8', .16, -.24), top=('#3a240c', .45), sat=1.06, low='#ffe8b0', mist=.3),
)
def blur(o, d, near=11.5, far=40., amt=1.):
    """奥と手前のぼかし"""
    k = np.clip((d - far) / 60, 0, 1) * 2.0 * amt + np.clip((near - d) / 3, 0, 1) * 2.6 * amt; L = [o] + [nd.gaussian_filter(o, (s, s, 0)) for s in (1., 2.2)]; a = np.clip(k, 0, 1)[..., None]; b = np.clip(k - 1, 0, 1)[..., None]; return (L[0] * (1 - a) + L[1] * a) * (1 - b) + L[2] * b
def field(id, src):
    q = MOOD[id]; c, z, pos, ix = T.load(src); a = np.clip(c[..., 3], 0, 1); Y, X = np.mgrid[0:H, 0:W].astype(float); o = srgb(np.clip(c[..., :3] / np.maximum(a, 1e-3)[..., None], 0, 1.6)); z = np.where(a > .5, z, 400.); o = lines(o, z, ix, .30)
    n, f, d0, d1 = q['fog']; t = np.clip(1 - np.exp(-np.clip(z - d0, 0, 999) / d1), 0, 1); g, gx, gy, gr, ga = q['glow']; e = np.exp(-(np.hypot((X - gx) / 1.25, Y - gy) / gr) ** 2); fc = ramp(np.clip(t * .55 + e * .75, 0, 1), [(0, n), (1, f)]); o = o * a[..., None]; o = over(o, fc, np.clip(t * q.get('dens', .94) + (1 - a), 0, 1))
    if q.get('sky'): o = np.where((a < .5)[..., None], q['sky'](X, Y, o), o)
    o = blur(o, np.where(a > .5, z, 100.), amt=q.get('blur', 1.))
    m = np.exp(-((pos[..., 2] - .8) / 1.3) ** 2) * np.clip((z - 24) / 14, 0, 1) * (.35 + .65 * fbm(X / 70, Y / 12, 77)) * (z < 399); o = over(o, np.broadcast_to(hx(q['low']), o.shape), m * q.get('mist', .45)) # 地表の霧
    rc, ra, rs = q['ray']; u = X + (Y - 60) * rs; r = np.clip((fbm(u / 40, u * 0 + 3, 90, 3) - .48) * 4.5, 0, 1) * np.clip((Y - 40) / 160, 0, 1) * np.clip((520 - Y) / 240, 0, 1) * (.3 + .7 * np.exp(-((X - gx) / 260) ** 2)); o = o + r[..., None] * hx(rc) * ra * (.35 + .65 * np.clip(z / 40, 0, 1))[..., None]; o = o + (e * ga * np.clip((z - 20) / 40, 0, 1))[..., None] * hx(g) * .5
    o = bloom(o, .82, ((3, .5), (11, .4), (26, .25))); tc, ta = q['top']; o = over(o, np.broadcast_to(hx(tc), o.shape), ta * np.clip(1 - Y / 230, 0, 1) ** 1.2); v = np.clip(np.hypot((X - 320) / 470, (Y - 330) / 430), 0, 1.3); o = o * (1.05 - .34 * v ** 2.4)[..., None]
    g_ = o.mean(-1, keepdims=True); o = np.clip(g_ + (o - g_) * q['sat'], 0, 1); o = o + (1 - o) ** 3 * np.array([.012, .016, .04]); return quantize(np.clip(o, 0, 1), 220)
if __name__ == '__main__': im = field(sys.argv[1], sys.argv[2]); im.save(sys.argv[3], optimize=True); print(im.size, os.path.getsize(sys.argv[3]))
