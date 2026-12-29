"""曲を書き出す。使用例: python render.py title town（省略時は全曲）"""
import importlib
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import soundfile as sf

import check
from song import SR

OUT = os.environ.get('XA_MUSIC_OUT', os.path.expanduser('~/xa-music-out'))
ALL = ['title', 'town', 'area1', 'area2', 'area3', 'area4', 'area5', 'battle1', 'battle2', 'strong', 'lord', 'last', 'win']


def main(names):
    os.makedirs(OUT, exist_ok=True)
    only = '--lint' in names    # 音を作成せず、譜面のみを点検する
    names = [n for n in names if n[:2] != '--']
    for n in names or ALL:
        t = time.time()
        s = importlib.import_module('tracks.' + n).make()
        if only:
            print(f'{n}: {s.build_clock()(s.intro + s.length):.1f}秒')
            check.lint(s, s.melody, s.quiet)
            continue
        x, loop = s.render()
        sf.write(f'{OUT}/{n}.wav', x, SR, subtype='PCM_24')
        if loop:
            np.savetxt(f'{OUT}/{n}.loop', [loop], fmt='%.6f')
        check.report(s, x, loop)
        check.lint(s, s.melody, s.quiet)
        print(f'  （{time.time() - t:.0f}秒で書き出し）')


if __name__ == '__main__':
    main(sys.argv[1:])
