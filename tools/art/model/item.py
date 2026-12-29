# 品物の絵を作成する。1つの立体から、アイコン（48×48ドット）と、手に持つ武器（64×64ドットを、斜め上・左・真上の3方向）を描画する
# 例: python item.py sword1 sword2（省略すると全て。-n は、まだ出力していない品物だけ）、確認用は python item.py sword1 cap1 -o /tmp/p.png
#
# 形（shape）と素材（SUBSTANCE）を分けて定義し、「形 × 素材 × 寸法」の組み合わせで品物を登録する。品物の定義は items_*.py に置く（自動で読み込む）
#   @shape
#   def sword(s, m, L=16, w=1.6): ...   s は舞台（dot.py の Stage）、m は素材。座標は、x が画面の右、y が奥、z が上。武器は、握る位置を原点とし、+z へ伸ばす
#   item('sword1', sword, 'iron', L=15)
# 出力先: tools/art/icons3d/＜id＞.png と tools/art/held3d/＜id＞.png。続けて tools/art で python icons.py と python weapons.py を実行すると、一覧の画像へ反映される（こちらは bpy が不要）
import sys, os, math, time, glob, importlib
import numpy as np
from PIL import Image
import bpy
from mathutils import Matrix
from kit3 import *
from clay import Clay
from dot import Stage, dots, palette, strip, save
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..')

class Sub:
    """素材。main は主となる部分、edge は刃や縁、trim は飾り、grip は握り、glow は光る部分。それぞれ (材質, 色)。材質は dot.py の MATS"""
    def __init__(m, main, edge=None, trim=('gold', '#e8b84a'), grip=('leather', '#7a4a2c'), glow=None, dark=None): m.main, m.edge, m.trim, m.grip, m.glow = main, edge or main, trim, grip, glow; m.dark = dark or (main[0], mix(main[1], '#000000', .45))
SUBSTANCE = dict(
    iron=Sub(('steel', '#9fb0c8'), ('steel', '#dfe9f6')), fang=Sub(('bone', '#ead6a8'), ('bone', '#fff4d8'), ('horn', '#a8443c'), ('leather', '#6a4030')), jade=Sub(('gem', '#38b880'), ('gem', '#a8f4cc'), ('gold', '#e8b84a'), ('leather', '#2f6a5c')),
    wood=Sub(('wood', '#9a6a3c'), ('wood', '#c8955a')), cloth=Sub(('cloth', '#5a86b8'), ('cloth', '#e8d8b0')), leather=Sub(('leather', '#a06a3c'), ('leather', '#d8a468')),
)
SHAPES, ITEMS = {}, {}
def shape(fn): SHAPES[fn.__name__] = fn; return fn
def item(id, fn, sub, held=None, tilt=45, spin=0, pitch=0, icon=True, **o):
    """品物の登録。sub は素材の名前、または Sub。held は、手に持った際の1単位の大きさ（基準画素。武器だけに指定する）、tilt はアイコンの傾き（度。0で直立）、spin は縦軸の周りの回転（度）、pitch は見下ろす角度（度。帽子や鉢など、上面を見せる品物に指定する）"""
    ITEMS[id] = dict(fn=fn, sub=SUBSTANCE[sub] if isinstance(sub, str) else sub, held=held, tilt=tilt, spin=spin, pitch=pitch, icon=icon, o=o)

LIGHT = dict(key=(3.4, '#fff4e0', (.55, .62, -.62)), fill=(.8, '#a8bcff', (-.8, .5, -.1)), rim=(2.6, '#d8e8ff', (-.5, -.6, -.45)), rim2=(1.6, '#ffe0b0', (.75, -.5, -.35)), sky=('#d8e4f8', '#4a4058', .9))
def _build(q):
    s = Stage(LIGHT); s.R = np.random.RandomState(5); q['fn'](s, q['sub'], **q['o']); return s, [o for o in bpy.context.scene.objects if o.type == 'MESH']
def _place(objs, M):
    for o in objs: o.matrix_world = M
def _bounds(objs, M): # 画面上の範囲（正投影）
    P = np.concatenate([np.array([v.co[:] for v in o.data.vertices]) for o in objs]); R = np.array(M); Q = P @ R[:3, :3].T + R[:3, 3]; return Q[:, 0].min(), Q[:, 0].max(), Q[:, 2].min(), Q[:, 2].max()
def draw(id, spp=24):
    """戻り値は (アイコン, 手に持つ絵の3枚)。どちらも変換後の (色, 不透明か)"""
    q = ITEMS[id]; icon, held = None, None; rot = lambda a: Matrix.Rotation(math.radians(a), 4, 'Y'); s, objs = _build(q)
    if q['icon']:
        M = rot(q['tilt']) @ Matrix.Rotation(math.radians(q['pitch']), 4, 'X') @ Matrix.Rotation(math.radians(q['spin']), 4, 'Z'); a, b, c, d = _bounds(objs, M); k = 21.4 / max(b - a, d - c); T = Matrix.Translation((-(a + b) / 2 * k, 0, -(c + d) / 2 * k)) @ Matrix.Scale(k, 4) @ M; _place(objs, T)
        for i, (p, e, col, z) in enumerate(s.lamps): s.lamps[i] = ((np.array(T) @ np.append(p, 1))[:3], e * k * k, col, z * k)
        icon = dots(s.shoot(24, foot=12, tilt=0, spp=spp), edge=.9, line=.45, sharp=.6)
    if q['held']:
        held = []
        for a in (45, -90, 0): s, objs = _build(q); _place(objs, rot(a) @ Matrix.Scale(q['held'], 4)); held.append(dots(s.shoot(32, foot=16, tilt=0, spp=spp), edge=.7, line=.5, sharp=.6))
    return icon, held
def make(id):
    t = time.time(); icon, held = draw(id)
    for d, f in (('icons3d', icon and [icon]), ('held3d', held)):
        if f: os.makedirs(f'{OUT}/{d}', exist_ok=True); save(strip(palette(f, 40)), f'{OUT}/{d}/{id}.png')
    print(f'{id}（{time.time() - t:.1f}秒）', flush=True)
def load():
    sys.path.insert(0, HERE)
    for f in sorted(glob.glob(HERE + '/items_*.py')): importlib.import_module(os.path.basename(f)[:-3])

# ---- 部品 ----
def blade(s, p, q, w, th, m, tip=2.6, w2=None, n=(0, -1, 0), ridge=True):
    """両刃の刀身。p は根元、q は切っ先、w は根元の幅の半分、w2 は先の幅、th は厚みの半分。m は素材"""
    p, q, n = V3(*p), V3(*q), unit(V3(*n)); u = unit(q - p); v = np.cross(u, n); w2 = w if w2 is None else w2; e = q - u * tip; V, C = [], []; mc, ec = np.array(rgb(m.main[1])), np.array(rgb(m.edge[1]))
    for c, r in ((p, w), (e, w2)): V += [c - v * r, c - v * r * .62 + n * th * .5, c + n * th, c + v * r * .62 + n * th * .5, c + v * r]; C += [ec, mc * 1.02, mc * .9, mc * .92, ec * .92]
    V.append(q); C.append(ec); tri = [(i, i + 1, i + 6, i + 5) for i in range(4)]; F3 = [(5 + i, 6 + i, 10) for i in range(4)]; W, Cc, F, G = [], [], [], []
    for f in tri: k = len(W); W += [V[a] for a in f]; Cc += [C[a] for a in f]; F.append((k, k + 1, k + 2, k + 3))
    for f in F3: k = len(W); W += [V[a] for a in f]; Cc += [C[a] for a in f]; G.append((k, k + 1, k + 2))
    s.add(np.array(W), [np.array(F), np.array(G)], np.clip(np.array(Cc), 0, 1), m.main[0], smooth=False)
def grip(s, a, b, r, m, wraps=5):
    """革を巻いた握り。a から b まで（z）"""
    s.tube([(0, 0, a), (0, 0, (a + b) / 2), (0, 0, b)], r, mix(m.grip[1], '#000000', .25), m.grip[0], 10, 4); [s.lathe([(r * .9, 0), (r * 1.18, .22), (r * .9, .44)], m.grip[1], m.grip[0], (0, 0, a + (b - a) * (i + .3) / wraps), (.18, 0, 1), 12) for i in range(wraps)]

if __name__ == '__main__':
    sys.modules['item'] = sys.modules['__main__']; load(); A = sys.argv[1:]; ids = [a for a in A if a in ITEMS]; bad = [a for i, a in enumerate(A) if a not in ITEMS and not a.startswith('-') and A[i - 1] != '-o']
    if bad: sys.exit(f'登録がない品物: {" ".join(bad)}')
    if '-o' in A:
        W = Image.new('RGBA', (48 * 4 + 64 * 9, 192 * len(ids)), (58, 74, 70, 255))
        for r, id in enumerate(ids): i, h = draw(id, 16); L = [(palette([i], 40)[0], 4)] if i else []; L += [(p, 3) for p in palette(h, 40)] if h else []; x = 0; [(W.alpha_composite(p.resize((p.width * k, p.height * k), 0), (x + j * 192, r * 192))) for j, (p, k) in enumerate(L)]
        W.save(A[A.index('-o') + 1])
    else:
        for id in ids or ITEMS:
            if '-n' not in A or not (os.path.exists(f'{OUT}/icons3d/{id}.png') or os.path.exists(f'{OUT}/held3d/{id}.png')): make(id)
