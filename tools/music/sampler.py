"""SFZ形式の録音音源を読み込み、1音ずつ書き出す簡易サンプラー。

音程、音量、立ち上がりは録音ごとに測定し、補正する。録音の状態のばらつきを、演奏へ持ち込まないためである。
"""
import hashlib
import json
import os
import re

import numpy as np
import soundfile as sf
from numba import njit

SR = 48000
CACHE = os.environ.get('XA_MUSIC_CACHE', os.path.expanduser('~/.cache/xa-music'))
NAMES = {'c': 0, 'd': 2, 'e': 4, 'f': 5, 'g': 7, 'a': 9, 'b': 11}


def midi(name):
    """'c4' を60とする音名を、MIDIのノート番号へ変換する。"""
    if isinstance(name, (int, float)):
        return name
    m = re.fullmatch(r'([a-gA-G])([#b]*)(-?\d+)', name)
    if not m:
        raise ValueError(f'音名として解釈できない: {name}')
    p = NAMES[m[1].lower()] + m[2].count('#') - m[2].count('b')
    return p + 12 * (int(m[3]) + 1)


def key_of(v):
    return int(v) if re.fullmatch(r'-?\d+', v) else midi(v)


def parse_sfz(path, root, defines=None):
    """region の一覧を返す。global、master、group の指定は region へ引き継ぐ。"""
    text = open(path, encoding='utf-8', errors='replace').read().replace('\r', '\n')
    base = os.path.dirname(path)

    def inc(m):
        q = os.path.join(base, m[1].replace('\\', '/'))
        return open(q, encoding='utf-8', errors='replace').read().replace('\r', '\n') if os.path.exists(q) else ''
    for _ in range(4):
        text = re.sub(r'#include\s+"([^"]+)"', inc, text)
    text = re.sub(r'//[^\n]*', '', text)
    dfn = dict(re.findall(r'#define\s+(\$\w+)\s+(\S+)', text))
    text = re.sub(r'#define\s+\$\w+\s+\S+', '', text)
    for k in sorted(dfn, key=len, reverse=True):
        text = text.replace(k, dfn[k])
    out, scope = [], {'control': {}, 'global': {}, 'master': {}, 'group': {}}
    for head, body in re.findall(r'<(\w+)>([^<]*)', text):
        ops = {}
        for m in re.finditer(r'(\w+)=(.*?)(?=\s+\w+=|\s*\n|\s*$)', body, re.S):
            ops[m[1]] = m[2].strip()
        if head == 'control':
            scope['control'].update(ops)
        elif head == 'global':
            scope.update(master={}, group={})
            scope['global'] = ops
        elif head == 'master':
            scope['group'] = {}
            scope['master'] = ops
        elif head == 'group':
            scope['group'] = ops
        elif head == 'region':
            r = {**scope['global'], **scope['master'], **scope['group'], **ops}
            if 'sample' not in r or r['sample'].startswith('*'):
                continue
            r['file'] = os.path.join(root, (scope['control'].get('default_path', '') + r['sample']).replace('\\', '/'))
            if 'key' in r:
                for k in ('lokey', 'hikey', 'pitch_keycenter'):
                    r.setdefault(k, r['key'])
            out.append(r)
    return out


@njit(cache=True, fastmath=True)
def _resample(x, start, ratio, n, half, beta):
    """窓関数付きの sinc 補間。ratio は入力の読み進み量（高い音へ移調すると1を超える）。"""
    ch = x.shape[1]
    out = np.zeros((n, ch), np.float32)
    cut = min(1.0, 1.0 / ratio) * 0.97
    width = half / cut
    m = x.shape[0]
    for i in range(n):
        pos = start + i * ratio
        a = int(np.ceil(pos - width))
        b = int(np.floor(pos + width))
        if a >= m:
            break
        for j in range(max(a, 0), min(b, m - 1) + 1):
            t = pos - j
            u = t / width
            w = 0.5 + 0.5 * np.cos(np.pi * u)
            s = cut * t
            v = 1.0 if abs(s) < 1e-9 else np.sin(np.pi * s) / (np.pi * s)
            v *= w * cut
            for c in range(ch):
                out[i, c] += v * x[j, c]
    return out


def _env(x, sr, win=0.01):
    n = max(1, int(sr * win))
    p = np.mean(x ** 2, axis=1) if x.ndim > 1 else x ** 2
    k = len(p) // n
    return np.sqrt(p[:k * n].reshape(k, n).mean(1) + 1e-14)


def _centre(pw, sr, nfft, f0, parts, first):
    """部分音ごとに山の重心を求め、音量で重み付けした中央値を音程のずれとする。合奏の録音では、山が広がるためである。"""
    cs = np.arange(-85, 86)
    got = []
    for h in parts:
        fr = f0 * h * 2 ** (cs / 1200)
        if fr[-1] > sr * 0.4:
            break
        v = np.interp(fr * nfft / sr, np.arange(len(pw)), pw)
        v = np.maximum(v - np.percentile(v, 30), 0)
        i = int(np.argmax(np.convolve(v, np.hanning(21), 'same')))
        lo, hi = max(0, i - 25), min(len(cs), i + 26)
        w = v[lo:hi]
        if w.sum() > 0 and abs(cs[i]) < 80:
            got.append((float((w * cs[lo:hi]).sum() / w.sum()), float(np.sqrt(w.max()))))
    if not got:
        return first
    got.sort()
    c = np.cumsum([g for _, g in got])
    return got[int(np.searchsorted(c, c[-1] / 2))][0]


def measure(path, key, pitched=True, flat=0.0, partial=None):
    """録音1件の、始まり、音量、音程のずれを測定する。"""
    x, sr = pcm(path, flat)
    _pcm.pop((path, flat))
    e = _env(x, sr)
    top = np.sort(e)[-max(1, len(e) // 50):].mean()
    on = int(np.argmax(e > top * 0.05))
    half = int(np.argmax(e > top * 0.5))
    a = max(0, on * 0.01 - 0.004)
    # 音量は、K特性に近い重みを掛けたうえで、最も大きい 0.4 秒を基準とする
    f = np.fft.rfft(x, axis=0)
    hz = np.fft.rfftfreq(len(x), 1 / sr)
    w = 1 / np.sqrt(1 + (45 / np.maximum(hz, 1)) ** 4) * np.sqrt((1 + (hz / 1500) ** 2 * 2.5) / (1 + (hz / 1500) ** 2))
    y = np.fft.irfft(f * w[:, None], len(x), axis=0)
    ey = _env(y, sr) ** 2
    k = min(len(ey), 40)
    loud = float(10 * np.log10(np.max(np.convolve(ey, np.ones(k) / k, 'valid')) + 1e-14))
    # 減衰が -45dB に達する位置
    tail = np.nonzero(e > top * (0.2 if flat else 0.0056))[0]
    end = float((tail[-1] + 1) * 0.01) if len(tail) else len(x) / sr
    cents, conf = 0.0, 0.0
    if pitched:
        f0 = 440 * 2 ** ((key - 69) / 12)
        s0 = int(min(half * 0.01 + 0.05, len(x) / sr * 0.5) * sr)
        seg = x[s0:s0 + int(2.5 * sr)].mean(1)
        if len(seg) > sr * 0.15:
            nfft = 1 << 19
            sp = np.abs(np.fft.rfft(seg * np.hanning(len(seg)), nfft))
            cs = np.arange(-90, 91)
            tot = np.zeros(len(cs))
            for h in range(1, 9):
                fr = f0 * h * 2 ** (cs / 1200)
                if fr[-1] > sr * 0.4:
                    break
                v = np.interp(fr * nfft / sr, np.arange(len(sp)), sp)
                tot += v / h ** 0.3 if h > 1 or f0 > 60 else 0
            i = int(np.argmax(np.convolve(tot, np.hanning(9), 'same')))
            cents, conf = float(cs[i]), float(tot[i] / (np.mean(tot) + 1e-12))
            cents = _centre(sp ** 2, sr, nfft, f0, (partial,) if partial else range(1, 9), cents)
    return dict(sr=sr, on=a, attack=float(max(0, half * 0.01 - a)), loud=loud, end=end, cents=cents, conf=conf, len=len(x) / sr, peak=float(np.abs(x).max()))


_pcm = {}


def pcm(path, flat=0.0):
    """録音を読み込む。flat は持続音の強弱をならす上限（dB）で、弱く始まる弦の録音の立ち上がりをそろえる。"""
    k = (path, flat)
    if k not in _pcm:
        x, sr = sf.read(path, dtype='float32', always_2d=True)
        if x.shape[1] == 1:
            x = np.repeat(x, 2, 1)
        if flat:
            hop = int(sr * 0.02)
            e = 20 * np.log10(_env(x, sr, 0.02))
            e = np.convolve(np.pad(e, 4, 'edge'), np.hanning(11)[1:-1] / np.hanning(11).sum(), 'valid')
            ref = np.percentile(e, 80)
            g = np.clip((ref - e) * 0.85, -6, flat)
            # 録音の終わりの減衰は持ち上げない
            live = np.nonzero(e > ref - 12)[0]
            g[live[-1]:] = np.minimum(g[live[-1]:], g[live[-1]])
            x = x * (10 ** (np.interp(np.arange(len(x)), np.arange(len(g)) * hop + hop / 2, g) / 20))[:, None].astype(np.float32)
        _pcm[k] = (x.astype(np.float32), sr)
    return _pcm[k]


class Instrument:
    def __init__(self, name, regions, pitched=True, release=None, sustain=False, tune=True, flat=None, partial=None):
        self.name, self.pitched, self.sustain, self.partial = name, pitched, sustain, partial
        self.tune = tune
        self.flat = (14.0 if sustain else 0.0) if flat is None else flat
        self.release = release
        self.regions = []
        cal = self._calibrate(regions)
        for r in regions:
            c = cal[r['file']]
            self.regions.append(dict(
                file=r['file'], lo=key_of(r.get('lokey', '0')), hi=key_of(r.get('hikey', '127')),
                key=key_of(r.get('pitch_keycenter', '60')), lovel=int(r.get('lovel', 0)), hivel=int(r.get('hivel', 127)),
                seq=(int(r.get('seq_position', 1)), int(r.get('seq_length', 1))),
                rand=(float(r.get('lorand', 0)), float(r.get('hirand', 1))),
                rel=float(r.get('ampeg_release', 0.3)), vol=float(r.get('volume', 0)), cal=c))
        self.keys = sorted({r['key'] for r in self.regions})

    def _calibrate(self, regions):
        os.makedirs(CACHE, exist_ok=True)
        path = os.path.join(CACHE, re.sub(r'\W', '_', self.name) + f'-{self.flat:g}.json')
        have = json.load(open(path)) if os.path.exists(path) else {}
        dirty = False
        for r in regions:
            f = r['file']
            if f not in have:
                have[f] = measure(f, key_of(r.get('pitch_keycenter', '60')), self.pitched, self.flat, self.partial)
                dirty = True
        if dirty:
            json.dump(have, open(path, 'w'))
        return have

    def pick(self, pitch, vel, rr, rnd):
        p = int(round(pitch))
        c = [r for r in self.regions if r['lo'] <= p <= r['hi']]
        if not c:
            near = min((min(abs(r['lo'] - p), abs(r['hi'] - p)) for r in self.regions))
            c = [r for r in self.regions if min(abs(r['lo'] - p), abs(r['hi'] - p)) == near]
        v = [r for r in c if r['lovel'] <= vel <= r['hivel']]
        if not v:
            near = min(min(abs(r['lovel'] - vel), abs(r['hivel'] - vel)) for r in c)
            v = [r for r in c if min(abs(r['lovel'] - vel), abs(r['hivel'] - vel)) == near]
        s = [r for r in v if (rr % r['seq'][1]) + 1 == r['seq'][0]] or v
        q = [r for r in s if r['rand'][0] <= rnd < r['rand'][1]] or s
        # 同じ条件の録音が複数ある場合は、順番に使用する
        return q[rr % len(q)]

    def note(self, pitch, vel, secs, rr=0, rnd=0.0, legato=False, detune=0.0, attack=None, release=None, swell=0.0, shape=None):
        """1音を書き出す。戻り値は（波形、拍に対して先行させる秒数）。"""
        r = self.pick(pitch, vel, rr, rnd)
        c = r['cal']
        x, sr = pcm(r['file'], self.flat)
        cents = (pitch - r['key']) * 100 if self.pitched else 0.0
        if self.pitched and self.tune and c['conf'] > 1.25 and abs(c['cents']) < 70:
            cents -= c['cents']
        ratio = 2 ** ((cents + detune) / 1200) * sr / SR
        rel = release if release is not None else (self.release if self.release is not None else r['rel'])
        skip = 0.0
        if legato:
            skip = min(c['attack'] * 0.6, 0.12)
        start = (c['on'] + skip) * sr
        avail = (c['end'] - c['on'] - skip) * sr / (ratio * SR)
        body = secs + rel if self.sustain else min(avail, secs + rel)
        n = int(body * SR)
        if n < 32:
            n = 32
        need = min(n, int(avail * SR))
        y = _resample(x, start, ratio, max(need, 1), 16, 0.0)
        if self.sustain and n > need:
            y = _stretch(y, n)
        t = np.arange(len(y)) / SR
        g = np.ones(len(y), np.float32)
        at = attack if attack is not None else (0.05 if legato else 0.002)
        k = max(2, int(at * SR))
        g[:k] *= np.sin(np.linspace(0, np.pi / 2, k)[:len(g[:k])]) ** (1 if legato else 1)
        off = int(secs * SR)
        if off < len(g):
            tail = t[off:] - secs
            if self.sustain:
                fade = np.cos(np.clip(tail / max(rel, 1e-3), 0, 1) * np.pi / 2) ** 2
            else:
                fade = np.exp(-tail / max(rel / 3, 1e-3))
            g[off:] *= fade
        if len(g) > 256:
            g[-128:] *= np.linspace(1, 0, 128)
        if self.sustain and swell:
            u = np.clip(t / max(secs, 0.05), 0, 1)
            g *= 10 ** ((swell * (np.sin(np.pi * np.clip(u, 0, 1) ** 0.8) - 0.7)) / 20)
        if shape is not None:
            g *= shape(t)
        level = -c['loud'] - 24 + vel_db(vel)
        y = y * (g * 10 ** (level / 20))[:, None]
        lead = min(max(c['attack'] - skip, 0) * 0.75, 0.085) if self.sustain else min(c['attack'], 0.03)
        return y.astype(np.float32), lead


def vel_db(v):
    """強さ（1から127）を音量へ変換する。100を0dBとし、弱い音は約 -26dB まで下がる。"""
    return 34 * np.log10(max(v, 4) / 100)


def _stretch(y, n):
    """録音より長い音は、中央の区間を交差させながら繰り返して延ばす。"""
    m = len(y)
    a, b = int(m * 0.35), int(m * 0.85)
    fade = min(int(0.6 * SR), (b - a) // 3)
    if fade < 64:
        return np.pad(y, ((0, n - m), (0, 0)))
    out = np.zeros((n, y.shape[1]), np.float32)
    out[:b] = y[:b]
    pos = b
    seg = y[a:b]
    w = np.sin(np.linspace(0, np.pi / 2, fade))[:, None]
    while pos < n:
        s = pos - fade
        out[s:pos] = out[s:pos] * w[::-1] + seg[:fade] * w
        k = min(n - pos, len(seg) - fade)
        out[pos:pos + k] = seg[fade:fade + k]
        pos += k
    return out


WORDS = {'ppp': 1, 'pp': 2, 'p': 3, 'soft': 3, 'mp': 4, 'med': 5, 'medium': 5, 'mf': 5, 'f': 6, 'loud': 6, 'ff': 7, 'fff': 8}


def octave(files):
    """音名の付け方（C4を60とするか、C3を60とするか）を、実際の高さから判定する。"""
    d = []
    for f, key in files[:: max(1, len(files) // 14)]:
        x, sr = sf.read(f, dtype='float32', always_2d=True)
        x = x.mean(1)
        a = int(np.argmax(np.abs(x))) + int(0.08 * sr)
        x = x[a:a + int(0.8 * sr)]
        if len(x) < 0.12 * sr:
            continue
        x = x * np.hanning(len(x))
        ac = np.fft.irfft(np.abs(np.fft.rfft(x, 2 * len(x))) ** 2)[:len(x)]
        ac /= ac[0]
        w = np.fft.irfft(np.abs(np.fft.rfft(np.hanning(len(x)), 2 * len(x))) ** 2)[:len(x)]
        ac = ac / np.maximum(w / w[0], 0.05)
        s = {}
        for o in (-24, -12, 0, 12, 24, 36):
            lag = sr / (440 * 2 ** ((key + o - 69) / 12))
            i = int(round(lag))
            if 8 < i < len(ac) - 8:
                r = max(1, int(i * 0.03))
                s[o] = ac[i - r:i + r + 1].max()
        best = max(s.values())
        d.append(max(o for o in s if s[o] > best * 0.88))
    return int(np.median(d)) // 12 * 12


def folder(name, path, pattern='.*', sustain=False, octaves=None, **kw):
    """ファイル名に音名と強さが含まれる録音の一覧から、音源を組み立てる。"""
    found = []
    for base, _, names in sorted(os.walk(path)):
        for n in sorted(names):
            if not n.lower().endswith(('.wav', '.flac', '.ogg')) or not re.search(pattern, os.path.relpath(os.path.join(base, n), path)):
                continue
            stem = n.rsplit('.', 1)[0]
            m = re.search(r'(?:^|_|-| )([A-Ga-g][#bs]?)(-?\d)(?=_|$|-| )', stem)
            if not m:
                continue
            key = midi(m[1].replace('s', '#') + m[2])
            rest = stem.replace(m[0], '_', 1)
            v = re.search(r'(?:vl|_v|Vel)(\d+)', rest)
            if v:
                v = int(v[1])
            else:
                w = [WORDS[t] for t in re.split(r'[_\d]+', rest.lower()) if t in WORDS]
                v = w[0] if w else 1
            found.append((os.path.join(base, n), key, v))
    if not found:
        raise FileNotFoundError(f'{name}: {path} {pattern}')
    if octaves is None:
        octaves = octave([(f, k) for f, k, _ in found])
    regions = []
    keys = sorted({k for _, k, _ in found})
    for i, k in enumerate(keys):
        lo = 0 if i == 0 else (keys[i - 1] + k) // 2 + 1
        hi = 127 if i == len(keys) - 1 else (k + keys[i + 1]) // 2
        vs = sorted({v for _, q, v in found if q == k})
        for j, v in enumerate(vs):
            for f, _, _ in [t for t in found if t[1] == k and t[2] == v]:
                regions.append(dict(sample=f, file=f, lokey=str(lo + octaves), hikey=str(hi + octaves), pitch_keycenter=str(k + octaves),
                                    lovel=str(127 * j // len(vs) + (1 if j else 0)), hivel=str(127 * (j + 1) // len(vs))))
    ins = Instrument(name, regions, sustain=sustain, **kw)
    ins.octaves = octaves
    return ins


def pieces(name, files, **kw):
    """音程のない打楽器を組み立てる。files は（強さの段階, ファイル）の一覧とする。"""
    vs = sorted({v for v, _ in files})
    regions = []
    for j, v in enumerate(vs):
        for f in [f for q, f in files if q == v]:
            regions.append(dict(sample=f, file=f, lovel=str(127 * j // len(vs) + (1 if j else 0)), hivel=str(127 * (j + 1) // len(vs))))
    return Instrument(name, regions, pitched=False, **kw)
