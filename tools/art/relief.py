# 画面部品の金具（窓の枠、札、帯、アイコンの枠、飾り）を、浮き彫りの高さから光を計算して描き、assets/ui/ に出力する
# 寸法の単位は、画面の基準（幅1280px）の1px。出力は2倍の細かさ。使用方法は css/kit.css を参照
import os, sys
import numpy as np
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/ui'); SS, UP = 4, 2
def blur(a, r):
    """ガウスぼかし"""
    n = int(r * 3) + 1; k = np.exp(-(np.arange(-n, n + 1) / r) ** 2 / 2); k /= k.sum(); p = np.pad(a, n)
    p = np.apply_along_axis(lambda v: np.convolve(v, k, 'valid'), 0, p); return np.apply_along_axis(lambda v: np.convolve(v, k, 'valid'), 1, p)
rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
METAL = {
    'gold': ['#1e1206', '#5a3a14', '#9a6c2a', '#d2a552', '#f6dc98', '#fffbe6'], 'brass': ['#140e06', '#3c2a12', '#6e5226', '#a5834a', '#d8bd84', '#fff3cc'], 'bronze': ['#120c08', '#33241a', '#5c4430', '#87694a', '#b79a74', '#ecdcb8'],
    'iron': ['#0c0f10', '#262d2d', '#454f4d', '#6e7a75', '#a2ada5', '#e2e8dc'], 'silver': ['#0e1216', '#333e48', '#647686', '#9db0bc', '#d6e4ea', '#ffffff'], 'leaf': ['#08140c', '#1c3a22', '#3a6a38', '#6ea254', '#b2d884', '#f2ffd0'],
}
GEM = {'jade': ['#04201a', '#0c5a48', '#24a07c', '#7ce8bc', '#eafff4'], 'ruby': ['#28060c', '#7a1426', '#d23c40', '#ff9a80', '#fff0e4'], 'sun': ['#3a1c04', '#a8641c', '#f0b440', '#ffe89a', '#fffdf0'], 'sky': ['#06142e', '#1c4a94', '#4a94e0', '#a4dcff', '#f4fcff'], 'violet': ['#180a2c', '#4c2488', '#9a5ce0', '#dcb0ff', '#fbf2ff']}

class Relief:
    def __init__(s, w, h):
        s.w, s.h = w, h; n = SS; y, x = np.mgrid[0:h * n, 0:w * n]; s.X, s.Y = (x + .5) / n, (y + .5) / n
        s.H = np.zeros(s.X.shape); s.M = np.zeros(s.X.shape, int); s.mats = [None]
    def mat(s, name):
        if name not in s.mats: s.mats.append(name)
        return s.mats.index(name)
    def put(s, z, m, base=0):
        z = np.where(z > 0, z + base, 0); k = z > s.H; s.H[k] = z[k]; s.M[k] = s.mat(m)
    def line(s, pts, r0, r1=None, m='gold', base=0, flat=1.0):
        """断面が半円の金線。太さは r0 から r1 へ変化する"""
        r1 = r0 if r1 is None else r1; best = np.zeros(s.X.shape); L = np.cumsum([0] + [np.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(pts, pts[1:])]); L = L / (L[-1] or 1)
        for i, (a, b) in enumerate(zip(pts, pts[1:])):
            dx, dy = b[0] - a[0], b[1] - a[1]; t = np.clip(((s.X - a[0]) * dx + (s.Y - a[1]) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1)
            d = np.hypot(s.X - a[0] - dx * t, s.Y - a[1] - dy * t); r = r0 + (r1 - r0) * (L[i] + (L[i + 1] - L[i]) * t); best = np.maximum(best, np.sqrt(np.clip(r * r - d * d, 0, None)) * flat)
        s.put(best, m, base); return s
    def curl(s, cx, cy, r, a0, turns, w0, w1, shrink=.18, m='gold', base=0, n=40):
        """渦巻き。a0 は始まりの角度、turns は回る角度（度。負は反時計回り）"""
        P = []
        for i in range(n + 1): k = i / n; a = np.radians(a0 + turns * k); q = r * (1 - (1 - shrink) * k); P.append((cx + np.cos(a) * q, cy + np.sin(a) * q))
        s.line(P, w0, w1, m, base); s.ball(*P[-1], w1 * 1.5, m, base); return s
    def leaf(s, p, q, w, m='gold', base=0, bend=0):
        """葉。p が付け根、q が先端。中央に葉脈の溝を彫る"""
        dx, dy = q[0] - p[0], q[1] - p[1]; l = np.hypot(dx, dy); ux, uy = dx / l, dy / l; u = ((s.X - p[0]) * ux + (s.Y - p[1]) * uy) / l; v = -(s.X - p[0]) * uy + (s.Y - p[1]) * ux - bend * np.sin(np.pi * np.clip(u, 0, 1))
        wide = w * np.sin(np.pi * np.clip(u, 0, 1) ** .72) ** .9; k = (u > 0) & (u < 1) & (np.abs(v) < wide); e = np.abs(v) / np.maximum(wide, 1e-6)
        z = np.sqrt(np.clip(1 - e ** 2, 0, 1)) * w * .55 * (1 - .45 * np.exp(-(v / (w * .13)) ** 2)) * (1 - .12 * np.cos((u * 9 - np.abs(v) / w * 1.6) * np.pi * 2)); s.put(np.where(k, z + .12, 0), m, base); return s
    def ball(s, x, y, r, m='gold', base=0): s.put(np.sqrt(np.clip(r * r - (s.X - x) ** 2 - (s.Y - y) ** 2, 0, None)), m, base); return s
    def gem(s, x, y, rx, ry, m='jade', rim='gold', base=0, edge=1.5):
        """菱形の宝石と、その台座"""
        d = np.abs(s.X - x) / (rx + edge) + np.abs(s.Y - y) / (ry + edge); s.put(np.where(d < 1, np.minimum(1.6, (1 - d) * min(rx, ry) * 1.7 + .1), 0), rim, base)
        d = np.abs(s.X - x) / rx + np.abs(s.Y - y) / ry; s.put(np.where(d < 1, np.minimum((1 - d) * min(rx, ry) * 1.1, min(rx, ry) * .55) + 1.62, 0), '*' + m, base); return s
    def render(s, shade=1.0, patina=.05):
        H, M = s.H, s.M; gy, gx = np.gradient(H, 1 / SS); nz = 1 / np.sqrt(gx ** 2 + gy ** 2 + 1); nx, ny = -gx * nz, -gy * nz; L = np.array([-.46, -.66, .6]); L = L / np.linalg.norm(L)
        lit = nx * L[0] + ny * L[1] + nz * L[2]; hv = L + np.array([0, 0, 1]); hv = hv / np.linalg.norm(hv); spec = np.clip(nx * hv[0] + ny * hv[1] + nz * hv[2], 0, 1)
        soft = blur(H, SS * 1.6); ao = np.clip((soft - H) * .5, 0, .5)
        rng = np.random.default_rng(5); nse = np.asarray(Image.fromarray(rng.random((s.h * 2, s.w * 2)).astype(np.float32)).resize((s.w * SS, s.h * SS), Image.BICUBIC)) - .5
        v = np.clip(.17 + .66 * np.clip(lit, -.2, 1) ** 1.0 * shade + .13 * np.clip(1 - np.abs(ny - .62) * 3.2, 0, 1) - ao + nse * patina, 0, 1); out = np.zeros(H.shape + (4,))
        for i, name in enumerate(s.mats):
            if not name: continue
            ramp = np.array([rgb(c) for c in (GEM[name[1:]] if name[0] == '*' else METAL[name])]); p = v * (len(ramp) - 1) * (1.0 if name[0] != '*' else .92); a = np.clip(p.astype(int), 0, len(ramp) - 2); f = (p - a)[..., None]; c = ramp[a] * (1 - f) + ramp[a + 1] * f
            c = c + (spec ** (60 if name[0] == '*' else 34) * (150 if name[0] == '*' else 105))[..., None]; k = M == i; out[k, :3] = np.clip(c, 0, 255)[k]
        cover = (M > 0).astype(np.float32); out[..., 3] = cover
        # 縁の外側に、細い影を落とす
        sh = blur(cover, SS * .8); sh = np.roll(np.roll(sh, int(SS * .7), 0), int(SS * .4), 1); dark = np.clip(sh * 1.7, 0, .85) * (1 - cover); a = out[..., 3] + dark; rgbp = out[..., :3] * out[..., 3:4] + np.array([5, 8, 6.]) * dark[..., None]
        q = SS // UP; b = lambda z: z.reshape(z.shape[0] // q, q, z.shape[1] // q, q, -1).mean((1, 3)); pa, pc = b(a[..., None]), b(rgbp); return np.concatenate([np.where(pa > 0, pc / np.maximum(pa, 1e-6), 0), pa * 255], -1).clip(0, 255).astype(np.uint8)
def turn(a): return np.concatenate([np.concatenate([a, a[:, ::-1]], 1), np.concatenate([a, a[:, ::-1]], 1)[::-1]], 0)
def save(name, a): os.makedirs(OUT, exist_ok=True); im = Image.fromarray(a if isinstance(a, np.ndarray) else np.asarray(a), 'RGBA'); im.save(f'{OUT}/{name}.webp', lossless=True, quality=100, method=6); print(name, im.size, os.path.getsize(f'{OUT}/{name}.webp'))
def ninecut(w, h, draw, **k):
    """左右と上下が対称な枠。1/4 を描き、光の向きを揃えるため全体で光を計算する"""
    r = Relief(w, h)
    for fx in (0, 1):
        for fy in (0, 1): draw(Mirror(r, fx, fy))
    return r.render(**k)
class Mirror:
    """左上の部品を、ほかの3つの角へ写す"""
    def __init__(s, r, fx, fy): s.r, s.fx, s.fy, s.w, s.h = r, fx, fy, r.w, r.h
    def p(s, a): return ((s.w - a[0]) if s.fx else a[0], (s.h - a[1]) if s.fy else a[1])
    def line(s, pts, *a, **k): s.r.line([s.p(q) for q in pts], *a, **k); return s
    def leaf(s, p, q, w, *a, bend=0, **k): s.r.leaf(s.p(p), s.p(q), w, *a, bend=bend * (-1 if s.fx != s.fy else 1), **k); return s
    def ball(s, x, y, *a, **k): s.r.ball(*s.p((x, y)), *a, **k); return s
    def gem(s, x, y, *a, **k): s.r.gem(*s.p((x, y)), *a, **k); return s
    def curl(s, cx, cy, r, a0, turns, *a, **k):
        x, y = s.p((cx, cy))
        if s.fx: a0, turns = 180 - a0, -turns
        if s.fy: a0, turns = -a0, -turns
        s.r.curl(x, y, r, a0, turns, *a, **k); return s

# ---- 部品 ----
def window(m='gold', gem='jade'):
    """窓の枠。角に宝石と、罫線から伸びる蔓と葉を置く"""
    def d(q):
        q.line([(70, 7), (24, 7), (7, 24), (7, 70)], 2.7, None, m); q.line([(70, 13.4), (30, 13.4), (13.4, 30), (13.4, 70)], .9, None, m)
        q.curl(31, 22, 8.4, -118, 330, 1.7, .8, .22, m); q.curl(22, 31, 8.4, -152, -330, 1.7, .8, .22, m)
        q.leaf((36, 12), (54, 19.4), 3.6, m, .8, bend=-2); q.leaf((12, 36), (19.4, 54), 3.6, m, .8, bend=2)
        q.gem(15, 15, 7.4, 7.4, gem, m, 1.6)
    return ninecut(140, 140, d)
def panel(m='brass', gem='jade'):
    """作業画面の枠。角の宝石と、二重の罫線"""
    def d(q):
        q.line([(48, 5), (17, 5), (5, 17), (5, 48)], 2.1, None, m); q.line([(48, 10), (21, 10), (10, 21), (10, 48)], .7, None, m)
        q.gem(10.4, 10.4, 5.2, 5.2, gem, m, 1.2); q.leaf((16, 6), (31, 5), 2.2, m, .9, bend=-.6); q.leaf((6, 16), (5, 31), 2.2, m, .9, bend=.6)
    return ninecut(96, 96, d)
def thin(m='bronze', stud=1.5):
    """欄の枠。細い罫線と、角の小さな鋲"""
    def d(q): q.line([(24, 1.6), (6, 1.6), (1.6, 6), (1.6, 24)], 1.1, None, m); q.line([(24, 4.4), (7, 4.4), (4.4, 7), (4.4, 24)], .45, None, m, flat=.7); q.ball(4.6, 4.6, stud, m, .4)
    return ninecut(48, 48, d)
def plate(m='bronze', on=False):
    """札の枠。角を落とした二重の罫線と、角の鋲"""
    def d(q):
        q.line([(32, 2.4), (10, 2.4), (2.4, 10), (2.4, 24)], 1.9 if on else 1.5, None, m); q.line([(32, 6.2), (11.8, 6.2), (6.2, 11.8), (6.2, 24)], .6, None, m, flat=.8)
        if on: q.gem(6.6, 6.6, 3.4, 3.4, 'sun', m, 1); q.leaf((10, 4), (22, 3), 1.9, m, .8, bend=-.6); q.leaf((4, 10), (3, 20), 1.9, m, .8, bend=.6)
        else: q.ball(6.6, 6.6, 2.1, m, .4)
    return ninecut(64, 48, d)
def finial(m='bronze', gem='jade'):
    """札の右端の飾り。左へ伸びる、一対の蔓"""
    r = Relief(76, 44); s = r
    for f in (1, -1):
        y = lambda v: 22 + v * f
        s.line([(66, y(2)), (58, y(5)), (48, y(5.4)), (38, y(3)), (22, y(1)), (4, 22)], 1.3, .35, m); s.curl(52, y(11), 6.2, -90 * f, -300 * f, 1.2, .55, .2, m); s.leaf((44, y(4.6)), (28, y(11)), 2.9, m, .3, bend=1.2 * f); s.leaf((60, y(5)), (68, y(15)), 2.7, m, .3, bend=1 * f)
    s.gem(66, 22, 5.2, 7.6, gem, m, 1); return r.render()
def ribbon(m='brass', gem='jade'):
    """見出しの帯の左端"""
    r = Relief(44, 34)
    for f in (1, -1):
        y = lambda v: 17 + v * f
        r.leaf((20, y(1)), (38, y(7.6)), 2.6, m, .2, bend=-1.4 * f); r.curl(24, y(8.4), 4.6, -90 * f + 180 * (f < 0) * 0, 250 * f, 1, .5, .2, m)
    r.line([(18, 17), (43, 17)], 1.1, .3, m); r.gem(12, 17, 6.6, 9.4, gem, m, .8); return r.render()
def slot(m, gem=None, stud=False):
    """アイコンの枠。gem を指定すると、角に宝石を付ける"""
    def d(q):
        q.line([(24, 2.3), (6.4, 2.3), (2.3, 6.4), (2.3, 24)], 2.0, None, m, flat=.9); q.line([(24, 5.2), (5.2, 5.2), (5.2, 24)], .55, None, m)
        if gem: q.gem(4.6, 4.6, 3.2, 3.2, gem, m, 1.4, 1.1)
        elif stud: q.ball(4.6, 4.6, 2.5, m, .6)
    return ninecut(48, 48, d)
def crest(m='gold', gem='jade'):
    """中央に置く、横長の飾り"""
    r = Relief(420, 56)
    for f in (1, -1):
        x = lambda v: 210 + v * f
        r.line([(x(16), 28), (x(60), 28), (x(120), 28), (x(206), 28)], 1.7, .25, m); r.curl(x(38), 18, 9, 90 if f > 0 else 90, -330 * f, 1.8, .7, .2, m); r.curl(x(62), 37, 7.4, -90, 320 * f, 1.5, .6, .2, m)
        r.leaf((x(22), 25), (x(50), 7), 4.4, m, .8, bend=2 * f); r.leaf((x(26), 31), (x(52), 48), 4, m, .8, bend=-2 * f); r.leaf((x(66), 27), (x(98), 17), 3.8, m, .6, bend=1.6 * f); r.leaf((x(74), 29), (x(108), 38), 3.4, m, .6, bend=-1.6 * f); r.leaf((x(108), 28), (x(140), 23.4), 2.2, m, .5); r.ball(x(150), 28, 2, m, .4)
    r.gem(210, 28, 11, 18, gem, m, 1.6, 2.6); return r.render()
PARTS = {
    'window': window, 'plate': plate, 'plate_on': lambda: plate('gold', True), 'finial': finial, 'finial_on': lambda: finial('gold', 'sun'), 'ribbon': ribbon, 'crest': crest, 'panel': panel, 'panel_on': lambda: panel('gold', 'sun'),
    'thin': thin, 'thin_on': lambda: thin('gold', 2),
    'slot0': lambda: slot('iron'), 'slot1': lambda: slot('brass', stud=True), 'slot2': lambda: slot('silver', 'sky'), 'slot3': lambda: slot('silver', 'violet'), 'slot4': lambda: slot('gold', 'sun'), 'slot5': lambda: slot('gold', 'ruby'),
}
if __name__ == '__main__':
    for k in sys.argv[1:] or PARTS: save(k, PARTS[k]())
