"""書き出した曲の音量、周波数の偏り、構成を測定し、譜面の不協和を一覧にする。"""
import numpy as np
import pyloudnorm
import scipy.signal as sg

from song import PRE, SR

NOTE = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']


def nm(p):
    return NOTE[int(p) % 12] + str(int(p) // 12 - 1)


def true_peak(x):
    m = 0
    for s in range(0, len(x), 1 << 18):
        m = max(m, np.abs(sg.resample_poly(x[max(0, s - 64):s + (1 << 18) + 64], 4, 1, axis=0)).max())
    return 20 * np.log10(m + 1e-12)


def bands(x):
    f, p = sg.welch(x.mean(1), SR, nperseg=16384)
    out = []
    for c in (31.5, 63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000):
        m = (f >= c / 2 ** .5) & (f < c * 2 ** .5)
        out.append(10 * np.log10(p[m].sum() + 1e-15))
    return np.array(out)


def report(song, x, loop):
    m = pyloudnorm.Meter(SR)
    b = bands(x)
    b = b - 10 * np.log10((10 ** (b / 10)).sum())
    side = 10 * np.log10(((x[:, 0] - x[:, 1]) ** 2).mean() / ((x[:, 0] + x[:, 1]) ** 2).mean())
    print(f'{song.name}: {len(x) / SR:.1f}秒 {m.integrated_loudness(x.astype(np.float64)):.1f} LUFS, TP {true_peak(x):.2f} dB, side {side:.1f} dB, crest {20 * np.log10(np.abs(x).max() / np.sqrt((x ** 2).mean())):.1f}')
    print('  帯域 31..16k:', ' '.join(f'{v:.0f}' for v in b))
    print('  パート:', ' '.join(f'{k}={a:.1f}({g:+.0f})' for k, (a, g) in song.stems.items()))
    st = []
    clock = song.build_clock()
    for bar in range(0, int((song.intro + song.length) / song.meter), 4):
        a = int((PRE + clock(bar * song.meter)) * SR)
        c = int((PRE + clock((bar + 4) * song.meter)) * SR)
        y = x[a:c]
        st.append(m.integrated_loudness(y.astype(np.float64)) if len(y) > SR * .5 else np.nan)
    print('  4小節ごと:', ' '.join(f'{v:.0f}' for v in st))
    if loop:
        a, c = (int(round(t * SR)) for t in loop)
        w = int(0.4 * SR)
        d = x[a - w // 2:a + w // 2] - x[c - w // 2:c + w // 2]
        print(f'  継ぎ目の差: {20 * np.log10(np.abs(d).max() + 1e-9):.1f} dBFS（最大）、曲の音量 {20 * np.log10(np.sqrt((x[a:a + SR] ** 2).mean()) + 1e-9):.1f} dBFS')


def lint(song, melody=(), quiet=()):
    """半音でぶつかる長い音と、和音に含まれない長い旋律の音を列挙する。"""
    notes = [(n['b'], n['b'] + n['d'] * (0.45 if n['s'] else 1), n['p'] + lay[2], p.name) for p in song.parts if p.name not in quiet for n in p.notes if not n.get('piece') for lay in p.layers[:1]]
    notes.sort()
    seen = {}
    for i, a in enumerate(notes):
        for c in notes[i + 1:]:
            if c[0] >= a[1] - 1e-6:
                break
            ov = min(a[1], c[1]) - c[0]
            iv = abs(a[2] - c[2])
            if ov >= 0.5 - 1e-6 and iv % 12 in (1, 11) and iv <= 25 and not (iv % 12 == 11 and min(a[2], c[2]) >= 40 and iv in (11, 23)):
                t = song.chords.chord(c[0]).tones
                if a[2] % 12 in t and c[2] % 12 in t and iv != 13:
                    continue    # 長七の和音などの、和音に含まれる響き
                seen.setdefault((round(c[0], 2)), []).append(f'{a[3]}:{nm(a[2])}/{c[3]}:{nm(c[2])}({ov:g})')
    for b, v in seen.items():
        print(f'  半音 {int(b // song.meter) + 1}小節 {b % song.meter + 1:g}拍', ' '.join(dict.fromkeys(v)))
    pr = song.chords
    for p in song.parts:
        if p.name not in melody:
            continue
        for n in p.notes:
            c = pr.chord(n['b'])
            pc = int(n['p'] + p.layers[0][2]) % 12
            if n['d'] >= 1 and pc not in c.tones and (pc - c.root) % 12 not in (2, 9, 11, 10):
                print(f'  和音外 {p.name} {int(n["b"] // song.meter) + 1}小節 {n["b"] % song.meter + 1:g}拍 {nm(n["p"])} / {c.name} ({n["d"]:g}拍)')
