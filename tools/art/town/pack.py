# ドット絵に変換した町と施設の絵を assets へ、灯りや建物の位置を js/townscape-map.js へ書き出す
# 例: python pack.py 作業フォルダー（town.exr, guild.exr, shop.exr, inn.exr, tavern.exr と、各 .json を置く）
import sys, os, json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from concurrent.futures import ProcessPoolExecutor
import finish
D = sys.argv[1]; ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..'); IDS = ['gate', 'guild', 'shop', 'inn', 'tavern']; ROOMS = dict(guild='#bcd8ff', shop='#ffd9a0', inn='#e8c0ff', tavern='#ffc890')
def one(k):
    src = f'{D}/{k}.exr'
    if not os.path.exists(src): return k, None
    im, ix = finish.town(src) if k == 'town' else finish.room(src, ROOMS[k]); im.save(f'{ROOT}/assets/bg_{k}.png', optimize=True); return k, ix
def main():
    with ProcessPoolExecutor(3) as ex: R = dict(ex.map(one, ['town', *ROOMS]))
    r = lambda v: round(v * 2) / 2; out = {}; ix = R['town']
    if ix is not None:
        m = np.where((ix >= 1) & (ix <= 5), ix, 0).astype(np.uint8)
        for i in range(1, 6): # 小さな隙間と離れた点を除き、輪郭を整える
            a = nd.binary_closing(m == i, iterations=2, border_value=0) & ((m == i) | (m == 0)); a = nd.binary_fill_holes(a) & ((m == i) | (m == 0)); L, n = nd.label(a); keep = np.isin(L, 1 + np.nonzero(nd.sum(a, L, range(1, n + 1)) > 60)[0]); m[m == i] = 0; m[keep] = i
        im = Image.fromarray(m, 'P'); im.putpalette(sum(([k * 40, 0, 0] for k in range(6)), [])); im.save(f'{ROOT}/assets/bg_town_mask.png', optimize=True); spots = {}
        for i, k in enumerate(IDS):
            y, x = np.nonzero(m == i + 1); x0, x1, y0, y1 = (float(np.percentile(a, q)) / 2 for a, q in ((x, .5), (x, 99.5), (y, .2), (y, 99.8))); top = x[y < y.min() + 40].mean() / 2; spots[k] = dict(x=r(x0), y=r(400 - y0), w=r(x1 - x0), h=r(y1 - y0), top=r(top)); print(k, spots[k])
        J = json.load(open(f'{D}/town.exr.json')); wy, wx = np.nonzero(ix == 7); L = wx < 320; falls = [[r(wx[s].min() / 2), r(400 - wy[s].min() / 2), r(np.ptp(wx[s]) / 2), r(np.ptp(wy[s]) / 2)] for s in (L, ~L)]
        ins = lambda p: -8 < p[0] < 328 and -8 < p[1] < 400; out = dict(SPOTS=spots, LAMPS=[[r(x), r(400 - y), s, c] for x, y, s, c in J['lamps'] if ins((x, y))], SMOKE=[[r(x), r(400 - y)] for x, y in J['smoke']], SPORES=[[r(x), r(400 - y)] for x, y in J['spores'] if ins((x, y))], FALLS=falls)
    out['ROOM_LAMPS'] = {k: [[r(x), r(400 - y), s, c] for x, y, s, c in json.load(open(f'{D}/{k}.exr.json'))] for k in ROOMS if os.path.exists(f'{D}/{k}.exr.json')}
    with open(f'{ROOT}/js/townscape-map.js', 'w') as f:
        f.write('// tools/art/town/pack.py が書き出す、町と施設の絵の座標。単位は基準画素、y は絵の下端からの高さ\n')
        for k, v in out.items(): f.write(f'export const {k} = {json.dumps(v)};\n')
if __name__ == '__main__': main()
