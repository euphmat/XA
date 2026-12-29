# 敵の絵を作成する。例: python foe.py wolf beetle（省略すると全て）、確認用に1枠だけの場合は python foe.py wolf -p 0 -o /tmp/p.png
import sys, os, re, math, time, importlib, glob, fcntl
import numpy as np
import cel
from cel import Stage, paint, palette, strip, save
cel.L_ = cel.L_ * (-1, 1, 1) # 敵は右を向くため、画面の中央の上から光を当てる
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..')
FOES = {}
def foe(size, **o):
    """敵の登録。size は枠の一辺（基準画素）。fit=True の場合は、9枚の絵がちょうど収まる大きさへ、出力の際に枠を縮小する。関数は (舞台, 姿勢) を受け取り、+x を向いた体を組み立てる"""
    def f(fn): FOES[fn.__name__] = (fn, size, o); return fn
    return f
class Pose:
    """姿勢。t は待機の周期（0〜1）、b は呼吸（-1〜1）、wind は溜め、hit は攻撃、hurt は負傷（いずれも0〜1）"""
    def __init__(s, t=0., wind=0., hit=0., hurt=0.): s.t, s.wind, s.hit, s.hurt = t, wind, hit, hurt; s.b = math.sin(2 * math.pi * t); s.act = hit - wind
    def wave(s, phase=0., n=1): return math.sin(2 * math.pi * (s.t * n + phase))
FRAMES = [Pose(k / 6) for k in range(6)] + [Pose(wind=1), Pose(hit=1), Pose(hurt=1)]
def draw(id, p, memo=None):
    fn, size, o = FOES[id]; s = Stage(None, memo); s.turn = o.get('turn', -28); fn(s, p); z = o.get('zoom', 1); z != 1 and enlarge(s, z); r = s.shoot(size, foot=o.get('foot', 5), tilt=o.get('tilt', 11), cx=o.get('cx', 0)); return paint(r, **o.get('paint', {}))[:2], r['marks']
def enlarge(s, z):
    """組み立てた体を、足元の中央を基準に z 倍にする"""
    import bpy; s.marks = {k: v * z for k, v in s.marks.items()}
    for b in bpy.context.scene.objects: b.scale = (z, z, z)
def fit(F):
    """全ての枠の絵が収まる、最小の正方形へ切り出す。戻り値は (枠, 一辺の長さ)"""
    m = np.any([f[0][1] for f in F], 0); y, x = np.nonzero(m); x0, x1, y0, y1 = x.min(), x.max() + 1, y.min(), y.max() + 1; n = int(math.ceil((max(x1 - x0, y1 - y0) + 2) / 4) * 4); ox, oy = (x0 + x1 - n) // 4 * 2, (y1 + 1 - n) // 2 * 2; q = 200; out = []
    for (c, a), k in F: P = lambda v: np.pad(v, [(q, q), (q, q)] + [(0, 0)] * (v.ndim - 2))[oy + q:oy + q + n, ox + q:ox + q + n]; out.append(((P(c), P(a)), {i: (v[0] - ox / 2, v[1] - oy / 2) for i, v in k.items()}))
    return out, n // 2
def make(id):
    t = time.time(); memo = {}; F = [draw(id, p, memo=memo if i < 6 else None) for i, p in enumerate(FRAMES)]; edge = [i for i, ((c, m), k) in enumerate(F) if m[0].any() or m[-1].any() or m[:, 0].any() or m[:, -1].any()]; F, size = fit(F) if FOES[id][2].get('fit') else (F, FOES[id][1]); ims = palette([f[0] for f in F], FOES[id][2].get('colors', 48)); D = f"{ROOT}/assets/{FOES[id][2].get('dir', 'foes')}"; os.makedirs(D, exist_ok=True); save(strip(ims), f"{D}/{id.split('.')[-1]}.png"); edge and print(f'  枠からはみ出ています: {edge}'); note(id, size, F[0][1]); print(f"{id} {size}（{time.time() - t:.0f}秒）", flush=True)
def note(id, size, marks):
    """js/enemies.js に登録済みの敵であれば、size、head、mouth を書き換える。未登録の場合は値を表示する"""
    m = {k: [round(v) for v in marks[k]] for k in marks}; txt = f"size: {size}" + ''.join(f", {k}: {m[k]}" for k in ('head', 'mouth') if k in m); path = f'{ROOT}/js/enemies.js'
    with open(path, 'r+') as f:
        fcntl.flock(f, fcntl.LOCK_EX); s = f.read(); e = re.search(r"\n  %s: \{\s*name: [^\n]*" % id, s); line = e and re.sub(r"art: '\w+'(, hue: -?\d+)?|size: \d+(, head: \[[^\]]*\])?(, mouth: \[[^\]]*\])?", txt, e[0], count=1) # art は、代用していた絵の指定
        if e and txt in line: f.seek(0); f.truncate(); f.write(s.replace(e[0], line))
        else: print(f"  js/enemies.js に追加してください: {txt}")
    rest = {k: v for k, v in m.items() if k not in ('head', 'mouth')}; rest and print(f"  {rest}")
def load():
    here = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, here)
    for f in sorted(glob.glob(here + '/foes_*.py')): importlib.import_module(os.path.basename(f)[:-3])
if __name__ == '__main__':
    sys.modules['foe'] = sys.modules['__main__']; load(); A = sys.argv[1:]; o = A[A.index('-o') + 1] if '-o' in A else None
    if o: ids = [a for a in A if a in FOES]; P = [int(v) for v in A[A.index('-p') + 1].split(',')] if '-p' in A else [0]; ims = [im for i in ids for im in palette([draw(i, FRAMES[p])[0] for p in P], 48)]; w = max(i.width for i in ims); from PIL import Image; b = Image.new('RGBA', (w * len(ims), w), (74, 92, 88, 255)); [b.alpha_composite(m, (k * w, w - m.height)) for k, m in enumerate(ims)]; b.resize((b.width * 4, b.height * 4), 0).save(o)
    else:
        for i in A or FOES: make(i)
