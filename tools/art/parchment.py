# メニューと情報欄の背景。樹海の古地図（1280×1600）と、窓の枠（SVG）を出力する
import math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
W, H, Q = 1280, 1600, 2
R = random.Random(7)
def noise(cell, seed):
    r = np.random.RandomState(seed); g = r.rand(H // cell + 3, W // cell + 3); y, x = np.mgrid[0:H, 0:W] / cell; j, i = y.astype(int), x.astype(int); v, u = y - j, x - i; u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
    return (g[j, i] * (1 - u) + g[j, i + 1] * u) * (1 - v) + (g[j + 1, i] * (1 - u) + g[j + 1, i + 1] * u) * v
fbm = lambda c, s: sum(noise(max(2, c >> k), s + k) * .5 ** (k + 1) for k in range(5)) / .97

# ---- 線画。銅版画のような細い線で描く ----
ink = Image.new('L', (W * Q, H * Q), 0); d = ImageDraw.Draw(ink); P = lambda *a: [v * Q for v in a]
def line(pts, w, a): d.line([(x * Q, y * Q) for x, y in pts], fill=a, width=max(1, round(w * Q)), joint='curve')
CX, CY = 640, 760
def branch(x, y, ang, n, w, depth, up):
    """枝分かれする枝（up=-1）と根（up=1）"""
    pts = [(x, y)]; bend = R.uniform(-.035, .035)
    for i in range(12):
        ang += bend + R.uniform(-.07, .07) + (math.pi / 2 * up - ang) * (.012 if up < 0 else .004); x += math.cos(ang) * n / 12; y += math.sin(ang) * n / 12; pts.append((x, y))
        if depth < 4 and i > 3 and R.random() < .13: branch(x, y, ang + R.choice((-1, 1)) * R.uniform(.45, .95), n * R.uniform(.35, .6), w * .5, depth + 2, up)
    line(pts, w, 205 if depth < 4 else 165)
    if w > 3: line([(a + w * .34, b) for a, b in pts], w * .22, 90)
    if depth >= 7 or n < 13:
        if up < 0:
            for _ in range(5):
                a, r = R.uniform(0, 6.28), R.uniform(3, 15); u, v = x + math.cos(a) * r, y + math.sin(a) * r; t = R.uniform(0, 6.28); s = R.uniform(3, 5.5); p, q = math.cos(t) * s, math.sin(t) * s
                d.polygon(P(u - p, v - q, u - q * .42, v + p * .42, u + p, v + q, u + q * .42, v - p * .42), outline=170, width=Q)
        return
    for s in ((-1, 1) if R.random() < .82 else (-1, 0, 1)): branch(x, y, ang + s * R.uniform(.22, .55), n * R.uniform(.70, .86), w * .66, depth + 1, up)
for k in range(-13, 14):  # 幹
    u = k / 13; pts = []
    for i in range(40): t = i / 39; y = CY - 190 + 380 * t; half = 30 + 60 * abs(t - .5) ** 2.2 * 4; pts.append((CX + u * half + 5 * math.sin(t * 7 + k * .7) * (1 - abs(u)), y))
    line(pts, 2.4 if abs(k) == 13 else 1, 210 if abs(k) == 13 else 120 + 40 * (k % 3 == 0))
for a in (-2.55, -2.15, -1.8, -1.35, -1.0, -.6): branch(CX + math.cos(a) * 46, CY - 175, a, 128, 12, 0, -1)
for a in (2.75, 2.3, 1.85, 1.3, .85, .4): branch(CX + math.cos(a) * 56, CY + 180, a, 118, 11, 1, 1)
for r, w, a in ((560, 2.4, 170), (548, 1, 150), (470, 1, 95), (596, 1, 130), (604, 2, 150)): d.ellipse(P(CX - r, CY - r, CX + r, CY + r), outline=a, width=round(w * Q))
for i in range(360):  # 方位の目盛り
    t = math.radians(i); r0 = 560 if i % 10 else 548; r1 = 596 if i % 30 == 0 else 578 if i % 10 == 0 else 569
    line([(CX + math.cos(t) * r0, CY + math.sin(t) * r0), (CX + math.cos(t) * r1, CY + math.sin(t) * r1)], 1.6 if i % 30 == 0 else 1, 150)
for i in range(16):
    t = math.radians(i * 22.5); r = 720 if i % 2 == 0 else 640; line([(CX + math.cos(t) * 606, CY + math.sin(t) * 606), (CX + math.cos(t) * r * 1.4, CY + math.sin(t) * r * 1.4)], 1, 60)
for i in range(8):  # 八方の葉飾り
    t = math.radians(i * 45); x, y = CX + math.cos(t) * 622, CY + math.sin(t) * 622; c, s = math.cos(t), math.sin(t); L, B = (34, 11) if i % 2 == 0 else (22, 8)
    d.polygon(P(x + c * L, y + s * L, x - s * B, y + c * B, x - c * L * .4, y - s * L * .4, x + s * B, y - c * B), outline=200, fill=70, width=Q)
for m, w, a in ((22, 3, 190), (32, 1, 170), (58, 1, 150)): d.rectangle(P(m, m, W - m, H - m), outline=a, width=round(w * Q))
for side in range(4):  # 縁の雷文
    n, long = (W - 116, True) if side < 2 else (H - 116, False); k = n // 26; st = n / k
    for i in range(k):
        a, b = 58 + i * st, 36 if side % 2 == 0 else ((H if long else W) - 54)
        pts = [(a, b + 17), (a, b), (a + st * .78, b), (a + st * .78, b + 12), (a + st * .3, b + 12), (a + st * .3, b + 6)]; line(pts if long else [(q, p) for p, q in pts], 1.2, 140)
for x, y in ((45, 45), (W - 45, 45), (45, H - 45), (W - 45, H - 45)): d.rectangle(P(x - 13, y - 13, x + 13, y + 13), outline=200, fill=0, width=Q); d.polygon(P(x, y - 11, x + 11, y, x, y + 11, x - 11, y), outline=200, fill=110, width=Q)
ink = np.asarray(ink.resize((W, H), Image.LANCZOS)).astype(float) / 255

# ---- 紙 ----
Y, X = np.mgrid[0:H, 0:W].astype(float); big, mid, fine = fbm(420, 1), fbm(90, 11), np.random.RandomState(3).rand(H, W)
v = .60 + .34 * (big - .5) + .22 * (mid - .5) + .05 * (fine - .5); fib = noise(2, 40) - .5; v += fib * .05
edge = np.minimum.reduce([X, W - X, Y, H - Y]); v -= .30 * np.exp(-edge / 70) + .16 * np.clip(np.hypot((X - CX) / 760, (Y - CY) / 940) - .55, 0, 1)
stain = np.abs(fbm(260, 21) - .52); v -= .10 * np.exp(-(stain / .012) ** 2) * (big > .45)
contour = np.abs(((fbm(300, 31) * 16) % 1) - .5); terrain = np.exp(-((.5 - contour) / .035) ** 2) * np.clip((np.hypot(X - CX, Y - CY) - 610) / 60, 0, 1) * (edge > 60)
C = np.array([[26, 20, 13], [66, 50, 31], [112, 88, 54], [156, 126, 80], [196, 166, 112], [222, 198, 148]], float); t = np.clip(v, 0, .999) * 5; i = np.minimum(t.astype(int), 4); f = (t - i)[..., None]; o = C[i] * (1 - f) + C[i + 1] * f
a = np.clip(ink * (.75 + .4 * (mid - .5)) + terrain * .22, 0, .85)[..., None]; o = o * (1 - a) + np.array([44, 28, 16]) * a
Image.fromarray(np.clip(o, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.3)).save('../../assets/parchment.webp', quality=62, method=6)
