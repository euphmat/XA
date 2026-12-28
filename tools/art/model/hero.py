# 人物の絵を作成する。共通の骨格に、職業ごとの髪と服（heroes_*.py）を着せ、全ての姿勢を描画する
# 例: python hero.py swordsman（省略すると全て）、確認用は python hero.py swordsman -p idle0,strike -l 0 -o /tmp/p.png
import sys, os, math, time, json, glob, importlib, re
import numpy as np
from PIL import Image
from kit3 import *
from clay import Clay
from dot import Stage, dots, palette, strip, save
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..')
SIZE, FOOT = 32, 4 # 枠の一辺と、足元から下端までの余白（基準画素）
HEROES, NPCS = {}, {}
def hero(looks):
    """職業の登録。looks は外見3種の指定（髪型や色）。関数は (舞台, 体, 外見) を受け取る"""
    def f(fn): HEROES[fn.__name__] = (fn, looks); return fn
    return f
def npc(fn): NPCS[fn.__name__] = (fn, [{}]); return fn

# ---- 姿勢 ----
# 座標は、x が前、y が左手側、z が上。R と L は手、fr と fl は足（右、左）、hip は腰、lean は前傾、twist は肩の回転（正で右肩が前）、
# head は (うつむき, 首の回転)、eye は目の形（open, shut, pain, joy）、sway は髪とマントの流れ（後ろへの強さ, 揺れ）
def P(**o): return {**dict(hip=(0, 0, 6.2), lean=0, twist=0, head=(0, 0), R=(1.6, -4.4, 7), L=(1.6, 4.4, 7), fr=(-.4, -1.9, 0), fl=(.4, 1.9, 0), eye='open', sway=(0, 0), roll=0, lift=0), **o}
def _run(k):
    t = 2 * math.pi * k / 6; a, b = math.sin(t), math.cos(t); f = lambda q: (3.6 * math.sin(q), max(0, math.cos(q)) * 2.6)
    r, l = f(t), f(t + math.pi); return P(hip=(.6, 0, 6.1 + .5 * abs(b)), lean=20, twist=-a * 14, head=(-8, 0), R=(1.2 - 3.6 * a, -3.8, 8.2 + abs(a)), L=(1.2 + 3.6 * a, 3.8, 8.2 + abs(a)), fr=(r[0], -1.5, r[1]), fl=(l[0], 1.5, l[1]), sway=(1, .3 * a))
POSES = {
    **{f'idle{k}': P(hip=(0, 0, 6.2 - .22 * (.5 - .5 * math.cos(math.pi * k / 2))), head=(1.5 * math.sin(math.pi * k / 2), 0), R=(1.5, -4.5, 7.1 - .3 * math.sin(math.pi * k / 2 + .6)), L=(1.7, 4.5, 7.1 - .3 * math.sin(math.pi * k / 2 + .6)), sway=(.08 + .1 * math.sin(math.pi * k / 2), .12 * math.cos(math.pi * k / 2))) for k in range(4)},
    'ready': P(hip=(-.6, 0, 5.6), lean=6, twist=-38, head=(4, 14), R=(-7, -.6, 14.6), L=(3.6, 2.6, 9.6), fr=(-2.6, -2, 0), fl=(2.4, 2, 0), sway=(.2, 0)), # 武器を後ろへ振りかぶる
    'mid': P(hip=(.8, 0, 5.8), lean=8, twist=0, head=(4, 0), R=(3.6, -5.4, 17), L=(-.6, 4.6, 8.6), fr=(-2.4, -2, 0), fl=(2.8, 2, 0), sway=(.7, 0)), # 頭上を通過する
    'strike': P(hip=(1.6, 0, 5), lean=20, twist=34, head=(-4, -10), R=(6.4, -1.4, 6.4), L=(-3.6, 4.4, 8), fr=(-3.4, -2, 0), fl=(3.6, 2, 0), sway=(.9, 0)), # 振り下ろす
    'cast': P(hip=(-.3, 0, 6), lean=-4, twist=10, head=(-8, 0), R=(4.4, -2.6, 11.4), L=(3.4, 3.4, 9), fr=(-1.6, -2, 0), fl=(1.4, 2, 0), sway=(.35, .25)),
    'cast1': P(hip=(-.3, 0, 6.1), lean=-5, twist=10, head=(-10, 0), R=(4.4, -2.6, 11.9), L=(3.4, 3.4, 9.5), fr=(-1.6, -2, 0), fl=(1.4, 2, 0), sway=(.5, -.25)),
    'hurt': P(hip=(-1.4, 0, 5.6), lean=-14, twist=16, head=(16, 0), R=(2.4, -5, 10.4), L=(1.6, 5, 9.6), fr=(-2.6, -2, 0), fl=(1.8, 2, .5), eye='pain', sway=(-.5, 0)),
    'guard': P(hip=(-.8, 0, 5), lean=8, twist=26, head=(8, -12), R=(.4, -3.4, 7), L=(4.4, 1.4, 9.8), fr=(-3, -2.2, 0), fl=(2.4, 2.2, 0), sway=(.1, 0)), # 身を守る
    'kneel': P(hip=(-.6, 0, 3.4), lean=20, twist=0, head=(22, 0), R=(3, -3.4, 3.6), L=(2.6, 3, 4.4), fr=(-3.6, -1.8, 0), fl=(1.8, 2, 0), eye='pain', sway=(-.1, 0)),
    'down': P(hip=(0, 0, 6.2), head=(0, 26), R=(.4, -5.6, 12.6), L=(1.4, 4.2, 8), fr=(.6, -1.6, 0), fl=(-1, 1.6, 1.4), eye='shut', roll=1, sway=(.1, 0)),
    'win': P(hip=(0, 0, 6.3), lean=-3, twist=-6, head=(-9, 0), R=(3.6, -6.2, 17.4), L=(1.4, 4, 6.6), fr=(-.8, -2, 0), fl=(.8, 2, 0), eye='joy', sway=(.15, .1)),
    **{f'run{k}': _run(k) for k in range(6)},
    'aim': P(hip=(-.4, 0, 5.6), lean=0, twist=-64, head=(0, 40), R=(-2.4, -2.6, 12.4), L=(6.6, .6, 12), fr=(-2.8, -1.8, 0), fl=(2.6, 1.8, 0), sway=(.15, 0)), # 弓を引き絞る
    'loose': P(hip=(-.6, 0, 5.6), lean=-3, twist=-74, head=(0, 46), R=(-6.6, -1.4, 12.6), L=(6.6, .6, 12), fr=(-2.8, -1.8, 0), fl=(2.6, 1.8, 0), sway=(-.4, .2)), # 矢を放った直後
    'summon': P(hip=(0, 0, 6.2), lean=-5, twist=-10, head=(-12, 0), R=(3.8, -6, 17.6), L=(4.8, 2.6, 9.6), fr=(-1.4, -2, 0), fl=(1.2, 2, 0), sway=(.6, .3)), # 片手に魔典、もう片方を掲げる
    'cross': P(hip=(-.6, 0, 4.8), lean=14, twist=0, head=(4, 0), R=(4.4, 1.6, 9.6), L=(4.6, -1.4, 8.8), fr=(-3, -2.2, 0), fl=(2.4, 2.2, 0), sway=(.1, 0)), # 両手の武器を交差させる
    'slash2': P(hip=(1.4, 0, 4.2), lean=26, twist=0, head=(-10, 0), R=(1, -7, 9.4), L=(1, 7, 9.4), fr=(-3.8, -2, 0), fl=(3.6, 2, 0), sway=(1.1, 0)), # 両腕を左右へ振り抜く
    'reap': P(hip=(-.8, 0, 5.4), lean=4, twist=-52, head=(4, 34), R=(-7, -.8, 13.6), L=(-2.2, 1.6, 11.6), fr=(-3, -2, 0), fl=(2.4, 2, 0), sway=(.1, 0)), # 長柄を肩の後ろへ振りかぶる
    'harvest': P(hip=(1.6, 0, 4.6), lean=26, twist=44, head=(-6, -20), R=(6.2, .8, 7.4), L=(3, 4, 7), fr=(-3.8, -2, 0), fl=(3.6, 2, 0), sway=(1.2, .3)), # 長柄を横へ振り抜く
    'rise': P(hip=(0, 0, 7), lean=-6, twist=0, head=(-14, 0), R=(1.4, -6.6, 12.4), L=(1.4, 6.6, 12.4), fr=(-.8, -1.4, .7), fl=(.8, 1.4, 1.2), sway=(.9, .5), lift=1.4), # 両腕を広げて浮き上がる
    'leap': P(hip=(.4, 0, 6.6), lean=12, twist=-20, head=(4, 0), R=(-6.6, -.8, 15.2), L=(3.8, 3.4, 10.6), fr=(-2.6, -1.8, 2.2), fl=(2, 1.8, 2.6), sway=(.3, .2), lift=1), # 跳躍の途中
}
NPC_POSES = [f'idle{k}' for k in range(4)]

# ---- 骨格 ----
def ik(a, b, l0, l1, hint):
    """付け根 a と先端 b から、肘や膝の位置を求める"""
    d = b - a; L = np.linalg.norm(d); q = min(1.45, max(1, L / (l0 + l1 - .1))); l0, l1 = l0 * q, l1 * q; m = l0 + l1 - .02 # 遠い位置へは、腕を伸ばして届かせる
    if L > m: b = a + d / L * m; d = b - a; L = m
    x = (l0 * l0 - l1 * l1 + L * L) / (2 * L + 1e-9); h = math.sqrt(max(0, l0 * l0 - x * x)); u = d / (L + 1e-9); v = np.asarray(hint, float); v = unit(v - u * (v @ u)); return a + u * x + v * h, b
class Body:
    """関節の位置と、衣服の部品。頭（H）、胸（B）、腰（W）の座標系を使用して部品を配置する"""
    def __init__(b, s, p, tall=1., wide=1., face_to=1):
        b.s, b.p, b.face_to = s, p, face_to; b.c = Clay(.30, .8); R_ = lambda rz=0, ry=0, rx=0: _m(rz, ry, rx); hx, hy, hz = p['hip']; b.sw = p['sway']; b.hip = V3(hx, hy, hz + p['lift'])
        b.root = np.eye(4); b.W = _t(b.hip) @ R_(rz=p['twist'] * .35); b.B = _t(b.hip) @ R_(ry=p['lean']) @ _t((0, 0, 3.2)) @ R_(rz=p['twist'])
        nk = (b.B @ (0, 0, 2.9, 1))[:3]; b.H = _t(nk) @ R_(rz=p['head'][1] + p['twist'] * .25 + 9 * b.face_to, ry=p['head'][0] + p['lean'] * .35) @ _t((.35, 0, 4.7)); b.neck = nk; L_ = p['lift']
        b.sh = {k: (b.B @ (0, y * 2.9 * wide, 1.75, 1))[:3] for k, y in (('R', -1), ('L', 1))}; b.ha, b.el, b.ft, b.kn, b.hj = {}, {}, {}, {}, {}
        for k, y in (('R', -1), ('L', 1)):
            t = V3(*p[k]) + (0, 0, L_); b.el[k], b.ha[k] = ik(b.sh[k], t, 3.05, 3.05, (-.7, y * .9, -.6)); f = V3(*p['fr' if k == 'R' else 'fl']) + (0, 0, L_ + .9); b.hj[k] = (b.W @ (0, y * 1.55, 0, 1))[:3]; b.kn[k], b.ft[k] = ik(b.hj[k], f, 2.75, 2.75, (1, y * .15, .1))
    def h(b, *p): return (b.H @ (*p, 1))[:3]
    def t(b, *p): return (b.B @ (*p, 1))[:3]
    def w(b, *p): return (b.W @ (*p, 1))[:3]
    def on(b, M): b.c.T.append(M); return b.c # with 文の代わりに、使用後は b.c.pop() を呼ぶ
    # ---- 素体 ----
    def face(b, skin, ear=True):
        c = b.on(b.H); c.ball((0, 0, 0), (4.7, 4.75, 4.5), skin, k=.6, mat='face', group=1); c.ball((1.1, 0, -1.7), (3.6, 3.7, 2.9), skin, k=1.4, mat='face', group=1)
        if ear: [c.ball((-.3, y * 4.7, -.9), (.9, .5, 1.2), skin, k=.3, mat='face', group=1) for y in (-1, 1)]
        c.pop(); c.rod(b.t(0, 0, 1.8), b.h(-.6, 0, -3), 1.5, 1.5, skin, mat='face', group=1)
    def torso(b, col, waist=None, chest=(2.5, 2.9, 2.5), mat='cloth', group=2):
        c = b.on(b.B); c.ball((0, 0, .6), chest, col, mat=mat, group=group); c.ball((0, 0, 1.6), (1.9, 2.9, 1.2), col, mat=mat, group=group); c.pop(); c.rod(b.t(0, 0, 0), b.w(0, 0, .4), 2.15, 2.1, waist or col, mat=mat, group=group, k=1.)
    def arms(b, sleeve, hand='#f0c09a', cuff=None, r=(1.35, 1.1, .95), glove=1.15, mat='cloth', only='RL', group=3):
        """袖と手。cuff は手首側の色"""
        for k in only: g = group + (k == 'L') * 10; b.c.rod(b.sh[k], b.el[k], r[0], r[1], sleeve, mat=mat, group=g, k=.8); b.c.rod(b.el[k], b.ha[k] - (b.ha[k] - b.el[k]) * .18, r[1], r[2], cuff or sleeve, mat=mat, group=g, k=.5); b.c.ball(b.ha[k], glove, hand, mat='face' if hand.startswith('#f') else 'leather', group=g, k=.25)
    def legs(b, col, boot, r=(1.5, 1.2, 1.05), mat='cloth', top=.45, sole='#2c1f22', bmat='leather', cuff=None):
        """脚と靴。top は靴の高さ（膝下での割合）"""
        for k in 'RL':
            g = 5 + (k == 'L') * 10; a, m, f = b.hj[k], b.kn[k], b.ft[k]; q = f + (m - f) * top; b.c.rod(a, m, r[0], r[1], col, mat=mat, group=g, k=.7); b.c.rod(m, q, r[1], r[2], col, mat=mat, group=g, k=.5); b.c.rod(q, f, r[2] + .25, r[2] + .05, boot, mat=bmat, group=g, k=.2)
            up = min(1, max(0, f[2] - .9 - b.p['lift']) / 2.6); d = V3(1.45, 0, -.25 - up * 1.1); b.c.rod(f + (0, 0, -.1), f + d, 1., .92, boot, mat=bmat, group=g, k=.5); b.c.rod(f + (-.3, 0, -.72), f + d + (.1, 0, -.5), .55, .55, sole, mat=bmat, group=g, k=.15)
            if cuff: b.c.push(q, *_dir(m - f)); b.c.ring((0, 0, 0), r[2] + .15, .42, cuff, mat=bmat, group=g, k=.2); b.c.pop()
    def skirt(b, col, L=3.4, r=(2.3, 3.5), mat='cloth', group=4, n=28, open_=0, hem=None, sway=1., front=0):
        """腰から広がる裾。open_ は前の開き（度）、front は前掛けのように前だけを覆う場合の幅（度）、hem は縁の色"""
        A = np.radians(np.linspace(-front / 2, front / 2, n + 1) if front else np.linspace(open_ / 2, 360 - open_ / 2, n + 1)); m = 7; V, C = [], []; knee = [(b.kn[k] - b.w(0, 0, 0)) for k in 'RL']
        for j in range(m + 1):
            t = j / m; z = .6 - L * t
            for a in A:
                q = r[0] + (r[1] - r[0]) * t ** .8 + .22 * t * math.sin(a * 7 + 1.3); d = V3(math.cos(a), math.sin(a) * .95, 0); p = b.w(*(d * q + (0, 0, z)))
                for u in knee: f = u @ np.append(d[:2], 0) - .2; p = p + d * max(0, f - q + 1.3) * t * .8 if d @ unit(u * (1, 1, 0) + 1e-6) > .55 else p # 膝で押し広げる
                p = p + V3(-1, .3 * b.sw[1], .25) * b.sw[0] * t * t * L * .5 * sway; V.append(p); C.append(rgb(hem) if hem and j >= m - 1 else np.array(rgb(col)) * (.86 + .2 * abs(math.cos(a * 3.5 + .65))))
        w = n + 1; F = np.array([(j * w + i, j * w + i + 1, j * w + w + i + 1, j * w + w + i) for j in range(m) for i in range(n)]); b.s.add(np.array(V), F, np.clip(C, 0, 1), mat)
    def cape(b, col, L=9, wd=3.2, flare=1.35, hem=None, mat='cloth', z=2.1, inner=None, n=12):
        """背中のマント。sway に応じて後ろへ流れる"""
        m = 10; V, C = [], []; f, q = b.sw; v = b.B[:3, :3] @ V3(-1, 0, 0); down = unit(V3(0, 0, -1) + V3(-1, 0, .15) * (.10 + 1.2 * max(f, 0)) + V3(.6, 0, 0) * max(-f, 0))
        for j in range(m + 1):
            t = j / m
            for i in range(n + 1):
                u = i / n * 2 - 1; w = wd * (1 + (flare - 1) * t); o = b.t(-1.2 - .9 * math.sin((1 - abs(u)) * 1.57), u * wd, z - .3 * abs(u)); p = o + down * L * t + (b.B[:3, :3] @ V3(0, u * (w - wd), 0)) + v * (.7 * math.sin(t * 2.4) + .35 * t * math.sin(u * 6 + q * 6)) + V3(0, q * 2 * t * t, f * 1.2 * t * t * math.sin(t * 4)); p[2] = max(p[2], .25 + .1 * abs(u)); V.append(p); C.append(rgb(hem) if hem and (j >= m or abs(u) > .93) else np.array(rgb(col)) * (.88 + .2 * abs(math.sin(u * 3 + .4))))
        k = n + 1; F = np.array([(j * k + i, j * k + i + 1, j * k + k + i + 1, j * k + k + i) for j in range(m) for i in range(n)]); b.s.add(np.array(V), F, np.clip(C, 0, 1), mat)
    # ---- 髪 ----
    def hair(b, cols, locks, cap=(5.1, 5.15, 4.7), at=(-.55, 0, .75), n=7, mat='hair', shell=True, sway=1.):
        """髪。cols は (影, 地, 明)。locks は (根元, 中間, 先, 太さ) の並びで、頭の座標系で指定する"""
        if shell: c = b.on(b.H); c.ball(at, cap, cols[1], mat=mat, group=6, k=.4); c.ball((3.9, 0, -2.3), (3.2, 3.9, 3.7), cols[0], mat=mat, group=6, cut=True); c.pop()
        for q in locks:
            r0, m, e, w = q[:4]; f = sway * max(0, -e[2] + 1) * .10; e = V3(*e) + V3(-b.sw[0] * 4 * f, b.sw[1] * 5 * f, b.sw[0] * 2.4 * f); m = V3(*m) + V3(-b.sw[0] * 1.4 * f, b.sw[1] * 2 * f, 0); b.s.tube([b.h(*r0), b.h(*m), b.h(*e)], [w, w * .86, .1], [cols[1], mix(cols[1], cols[2], .55), cols[2]] if len(q) < 5 else q[4], mat, n, 6, shadow=False)
    def eyes(b, iris='#3a6ab0', ink='#2a1a2c', white='#ffffff', brow=None): b.eye = (b.p['eye'], iris, ink, white, brow); [b.s.mark(k, b.h(4.45, y * 2.05, -1.35)) for k, y in (('eyeR', -1), ('eyeL', 1))]; b.s.mark('mouth', b.h(4.4, 0, -3.4))
def _t(v): M = np.eye(4); M[:3, 3] = v; return M
def _m(rz=0, ry=0, rx=0):
    a, b, c = (math.radians(v) for v in (rz, ry, rx)); M = np.eye(4); M[:3, :3] = np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]]) @ np.array([[math.cos(b), 0, math.sin(b)], [0, 1, 0], [-math.sin(b), 0, math.cos(b)]]) @ np.array([[1, 0, 0], [0, math.cos(c), -math.sin(c)], [0, math.sin(c), math.cos(c)]]); return M
def _dir(v): v = unit(v); return math.degrees(math.atan2(v[1], v[0])), math.degrees(math.acos(np.clip(v[2], -1, 1))), 0

# ---- 目と口。描画後に、ドット単位で描き加える ----
EYE = dict(open=(['kkk', 'kwi', 'kii', '.ii'], ['kk', 'wi', 'ii', 'ii']), shut=(['...', 'k.k', '.k.', '...'], ['..', 'k.', 'kk', '..']), pain=(['k..', '.kk', 'k..', '...'], ['.k', 'k.', '.k', '..']), joy=(['...', 'kk.', '..k', '...'], ['..', 'kk', '..', '..']))
def features(im, z, marks, eye, look):
    """marks は基準画素での位置。髪などで隠れたドットは描かない"""
    kind, iris, ink, white, brow = eye; near, far = EYE[kind]; pal = dict(k=ink, i=iris, w=white); flip = look > 0
    def put(name, rows, dx):
        x, y, d = marks[name]
        for j, r in enumerate(rows):
            for i, ch in enumerate(r if not flip else r[::-1]):
                X, Y = int(round(x * 2)) + (i if not flip else i - len(r) + 1) + dx, int(round(y * 2)) + j - 2
                if ch != '.' and 0 <= X < im.shape[1] and 0 <= Y < im.shape[0] and z[Y, X] > d - .75: im[Y, X] = rgb(pal[ch])
    put('eyeL' if not flip else 'eyeL', near, -1 if not flip else 1); put('eyeR', far, 0)
    x, y, d = marks['mouth']; X, Y = int(round(x * 2)), int(round(y * 2))
    if z[Y, X] > d - .75:
        for k in range(2 if kind == 'pain' else 1): im[Y + k, X] = np.array(rgb('#a8504c'))
        if kind == 'joy': im[Y, X + 1] = rgb('#a8504c'); im[Y, X - 1] = rgb('#a8504c')

def draw(kind, id, look, pose, spp=16, memo=None):
    fn, looks = (HEROES if kind == 'hero' else NPCS)[id]; p = POSES[pose]; s = Stage(dict(rim=(3., '#dbe8ff', (.55, -.62, -.42)), rim2=(1.4, '#ffe2b8', (-.75, -.55, -.35))) if kind == 'hero' else None, memo); s.turn = 218 if kind == 'hero' else -38; b = Body(s, p, face_to=1 if kind == 'hero' else -1); fn(s, b, looks[look]); s.clay(b.c)
    for k in 'RL': s.mark('hand' + k, b.ha[k])
    if p['roll']: # 仰向けに倒れた姿勢。頭を後ろ（画面の右）へ向ける
        import bpy; M = _t((8.6, 0, 4.6)) @ _m(ry=-90) @ _m(rz=-26) ; from mathutils import Matrix
        T = Matrix(M.tolist()); [setattr(o, 'matrix_world', _rz(s.turn) @ T) for o in bpy.context.scene.objects if o.type == 'MESH']; s.marks = {k: (M @ (*v, 1))[:3] for k, v in s.marks.items()}
    r = s.shoot(SIZE, foot=FOOT, spp=spp, tilt=9); im, m = dots(r, edge=.7, line=.55, sharp=.5); z = r['z']; SS = z.shape[0] // (SIZE * 2); zc = np.where(r['c'][..., 3] > .5, z, 1e6)[SS // 2::SS, SS // 2::SS]; t = math.radians(s.turn); mk = {}
    for k, v in s.marks.items(): w = np.array([[math.cos(t), -math.sin(t), 0], [math.sin(t), math.cos(t), 0], [0, 0, 1]]) @ v; mk[k] = (*r['marks'][k], float((w - s.eye) @ s.view[2]))
    if getattr(b, 'eye', None): features(im, zc, mk, b.eye, 1 if kind != 'hero' else 0)
    return im, m, {k: [round(v * 2) / 2 for v in r['marks'][k]] for k in r['marks']}
def _rz(d): from mathutils import Matrix; return Matrix.Rotation(math.radians(d), 4, 'Z')

def make(kind, id):
    t = time.time(); names = list(POSES) if kind == 'hero' else NPC_POSES; looks = range(len((HEROES if kind == 'hero' else NPCS)[id][1])); rows, hands = [], None
    for l in looks:
        memo = {}; F = [draw(kind, id, l, n, memo=memo if n.startswith('idle') else None) for n in names]; rows += palette([f[:2] for f in F], 64); hands = hands or {n: [f[2]['handR'], f[2]['handL']] for n, f in zip(names, F)}
    os.makedirs(f'{ROOT}/assets/heroes', exist_ok=True); save(strip(rows, len(names)), f'{ROOT}/assets/heroes/{id}.png'); print(f'{id}（{time.time() - t:.0f}秒）', flush=True)
    if kind == 'hero': write_map(id, names, hands)
def write_map(id, names, hands):
    """js/hero-map.js に、姿勢の並びと、手の位置（足元の中央を原点とする基準画素。右手、左手の順）を記録する"""
    import fcntl; lock = open('/tmp/hero-map.lock', 'w'); fcntl.flock(lock, fcntl.LOCK_EX) # 複数の職業を同時に描画する場合に備える
    f = f'{ROOT}/js/hero-map.js'; H = json.loads(re.search(r'HANDS = (\{.*?\});', open(f).read(), re.S).group(1)) if os.path.exists(f) else {}; H[id] = {n: [[round(x - SIZE / 2, 1), round(y - SIZE + FOOT, 1)] for x, y in v] for n, v in hands.items()}
    body = ',\n'.join(f'  {json.dumps(k)}: {json.dumps(H[k], separators=(",", ":"))}' for k in sorted(H)); open(f, 'w').write(f'// tools/art/model/hero.py が出力した、人物の姿勢の並びと手の位置。手作業では変更しない\nexport const POSES = {json.dumps(names)};\nexport const HANDS = {{\n{body}\n}};\n')
def load():
    here = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, here)
    for f in sorted(glob.glob(here + '/heroes_*.py')): importlib.import_module(os.path.basename(f)[:-3])
if __name__ == '__main__':
    sys.modules['hero'] = sys.modules['__main__']; load(); A = sys.argv[1:]; o = A[A.index('-o') + 1] if '-o' in A else None; kind = lambda i: 'hero' if i in HEROES else 'npc'
    if o:
        ids = [a for a in A if a in HEROES or a in NPCS]; ps = A[A.index('-p') + 1].split(',') if '-p' in A else ['idle0']; ls = [int(v) for v in A[A.index('-l') + 1].split(',')] if '-l' in A else [0]; ims = [im for i in ids for l in ls for im in palette([draw(kind(i), i, l, q, 12)[:2] for q in ps], 64)]; g = strip(ims, len(ps)); b = Image.new('RGBA', g.size, (74, 92, 88, 255)); b.alpha_composite(g); k = 5 if b.width < 500 else 4 if b.width < 700 else 2; b.resize((b.width * k, b.height * k), 0).save(o)
    else:
        for i in A or [*HEROES, *NPCS]: make(kind(i), i)
