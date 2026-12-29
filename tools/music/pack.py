"""書き出した曲を圧縮して assets/bgm に置き、曲の一覧（js/tracks.js）を更新する。使用例: python pack.py（render.py の実行後）"""
import hashlib
import importlib
import json
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import pyloudnorm
import soundfile as sf

import check
from render import ALL, OUT
from song import SR

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
RATE = '160k'


def main(names):
    dst = os.path.join(ROOT, 'assets', 'bgm')
    os.makedirs(dst, exist_ok=True)
    total = 0
    rows = []
    for n in ALL:
        ogg = f'{dst}/{n}.ogg'
        if not names or n in names or not os.path.exists(ogg):
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{OUT}/{n}.wav', '-c:a', 'libopus', '-b:a', RATE, '-compression_level', '10', '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', ogg], check=True)
        a, b = np.loadtxt(f'{OUT}/{n}.loop')
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', ogg, '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-'], check=True, capture_output=True).stdout
        x = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
        i, j, w = round(a * SR), round(b * SR), SR // 4
        gap = np.abs(x[i - w:i + w] - x[j - w:j + w])                       # 折り返しの前後0.25秒の食い違い
        step = np.abs(x[i] - x[j - 1]).max() / (np.abs(np.diff(x[j - w:j + w], axis=0)).max() + 1e-9)
        size = os.path.getsize(ogg)
        total += size
        title = importlib.import_module('tracks.' + n).make().title
        print(f'{n:8s} {title}  {len(x) / SR:6.1f}秒 {size / 1e6:4.2f}MB {pyloudnorm.Meter(SR).integrated_loudness(x):6.1f} LUFS TP {check.true_peak(x):5.2f} dB  継ぎ目 {20 * np.log10(np.sqrt((gap ** 2).mean()) + 1e-9):6.1f} dBFS、段差 {step:.2f}')
        with open(ogg, 'rb') as f:
            rows.append(f"  {n}: {{ name: {json.dumps(title, ensure_ascii=False)}, from: {a:.6f}, to: {b:.6f}, v: '{hashlib.sha256(f.read()).hexdigest()[:8]}' }},")
    with open(os.path.join(ROOT, 'js', 'tracks.js'), 'w') as f:
        f.write('// 曲の一覧。tools/music/pack.py が作成するため、直接編集しない。\n// name: 曲名 ／ from、to: 繰り返す区間（秒） ／ v: 音声ファイルの版（内容が変わった場合に、保存済みのファイルを使用しないための符号）\nexport const TRACKS = {\n' + '\n'.join(rows) + '\n};\n')
    print(f'合計 {total / 1e6:.1f}MB')


if __name__ == '__main__':
    main(sys.argv[1:])
