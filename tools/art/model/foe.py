# 敵の絵を作成する。例: python foe.py wolf beetle（省略すると全て）、確認用に1枠だけの場合は python foe.py wolf -p 0 -o /tmp/p.png
import sys, os, math, time, importlib, glob
import numpy as np
import dot
from dot import Stage, dots, palette, strip, save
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
def draw(id, p, spp=20, memo=None):
    fn, size, o = FOES[id]; s = Stage(o.get('light'), memo); s.turn = o.get('turn', -28); fn(s, p); r = s.shoot(size, foot=o.get('foot', 5), spp=spp, tilt=o.get('tilt', 11), cx=o.get('cx', 0)); return dots(r, **o.get('dots', {})), r['marks']
def make(id):
    t = time.time(); memo = {}; F = [draw(id, p, memo=memo if i < 6 else None) for i, p in enumerate(FRAMES)]; ims = palette([f[0] for f in F], FOES[id][2].get('colors', 60)); os.makedirs(f'{ROOT}/assets/foes', exist_ok=True); save(strip(ims), f'{ROOT}/assets/foes/{id}.png'); m = F[0][1].get('head'); print(f"{id}: size {FOES[id][1]}, head {[round(v) for v in m] if m else None}（{time.time() - t:.0f}秒）", flush=True)
def load():
    here = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, here)
    for f in sorted(glob.glob(here + '/foes_*.py')): importlib.import_module(os.path.basename(f)[:-3])
if __name__ == '__main__':
    sys.modules['foe'] = sys.modules['__main__']; load(); A = sys.argv[1:]; o = A[A.index('-o') + 1] if '-o' in A else None
    if o: ids = [a for a in A if a in FOES]; P = [int(v) for v in A[A.index('-p') + 1].split(',')] if '-p' in A else [0]; ims = [im for i in ids for im in palette([draw(i, FRAMES[p], 12)[0] for p in P], 60)]; w = max(i.width for i in ims); from PIL import Image; b = Image.new('RGBA', (w * len(ims), w), (74, 92, 88, 255)); [b.alpha_composite(m, (k * w, w - m.height)) for k, m in enumerate(ims)]; b.resize((b.width * 4, b.height * 4), 0).save(o)
    else:
        for i in A or FOES: make(i)
