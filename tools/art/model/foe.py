# 敵の絵を作成する。例: python foe.py wolf beetle（省略すると全て）、確認用に1枠だけの場合は python foe.py wolf -p 0 -o /tmp/p.png
import sys, os, re, math, time, importlib, glob, fcntl
import numpy as np
import cel
from cel import Stage, paint, palette, strip, save
cel.L_ = cel.L_ * (-1, 1, 1) # 敵は右を向くため、画面の中央の上から光を当てる
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..')
FOES = {}
def foe(size, **o):
    """敵の登録。size は枠の一辺（基準画素）。関数は (舞台, 姿勢) を受け取り、+x を向いた体を組み立てる"""
    def f(fn): FOES[fn.__name__] = (fn, size, o); return fn
    return f
class Pose:
    """姿勢。t は待機の周期（0〜1）、b は呼吸（-1〜1）、wind は溜め、hit は攻撃、hurt は負傷（いずれも0〜1）"""
    def __init__(s, t=0., wind=0., hit=0., hurt=0.): s.t, s.wind, s.hit, s.hurt = t, wind, hit, hurt; s.b = math.sin(2 * math.pi * t); s.act = hit - wind
    def wave(s, phase=0., n=1): return math.sin(2 * math.pi * (s.t * n + phase))
FRAMES = [Pose(k / 6) for k in range(6)] + [Pose(wind=1), Pose(hit=1), Pose(hurt=1)]
def draw(id, p, memo=None):
    fn, size, o = FOES[id]; s = Stage(None, memo); s.turn = o.get('turn', -28); fn(s, p); r = s.shoot(size, foot=o.get('foot', 5), tilt=o.get('tilt', 11), cx=o.get('cx', 0)); return paint(r, **o.get('paint', {}))[:2], r['marks']
def make(id):
    t = time.time(); memo = {}; F = [draw(id, p, memo=memo if i < 6 else None) for i, p in enumerate(FRAMES)]; ims = palette([f[0] for f in F], FOES[id][2].get('colors', 48)); D = f"{ROOT}/assets/{FOES[id][2].get('dir', 'foes')}"; os.makedirs(D, exist_ok=True); save(strip(ims), f"{D}/{id.split('.')[-1]}.png"); cut = [i for i, m in enumerate(ims) if (lambda b: b[0] == 0 or b[1] == 0 or b[2] == m.width or b[3] == m.height)(m.getbbox())]; cut and print(f'  枠からはみ出ています: {cut}'); note(id, FOES[id][1], F[0][1]); print(f"{id}（{time.time() - t:.0f}秒）", flush=True)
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
