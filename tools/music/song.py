"""楽譜の記述、演奏の揺らぎ、ミキシング、ループの処理を行う。"""
import hashlib
import json
import multiprocessing
import os
import random
import re
from fractions import Fraction
from functools import partial

import numpy as np
import pyloudnorm
import scipy.signal as sg
from numba import njit

import bank
from sampler import CACHE, SR, midi

TAIL = 7.0      # ループの折り返しに先立って、残響が消えるまでの秒数
PRE = 0.15      # 冒頭の余白
POST = 0.5      # 末尾の余白（圧縮音声の端の乱れを避ける）
VERSION = 1     # 演奏の処理を変更した場合に増やす

QUAL = {
    '': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 7, 10), 'maj7': (0, 4, 7, 11), 'm7': (0, 3, 7, 10), 'sus4': (0, 5, 7), 'sus2': (0, 2, 7),
    'add9': (0, 4, 7, 14), 'madd9': (0, 3, 7, 14), 'm9': (0, 3, 7, 10, 14), 'maj9': (0, 4, 7, 11, 14), '9': (0, 4, 7, 10, 14), 'dim': (0, 3, 6),
    'dim7': (0, 3, 6, 9), 'm7b5': (0, 3, 6, 10), 'aug': (0, 4, 8), '6': (0, 4, 7, 9), 'm6': (0, 3, 7, 9), '7sus4': (0, 5, 7, 10), '5': (0, 7),
    '6/9': (0, 4, 7, 9, 14), 'mmaj7': (0, 3, 7, 11), '7b9': (0, 4, 7, 10, 13), 'maj7#11': (0, 4, 7, 11, 18), 'sus24': (0, 2, 5, 7),
}
PC = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


class Chord:
    def __init__(self, text):
        m = re.fullmatch(r'([A-G])([#b]?)(.*?)(?:/([A-G])([#b]?))?', text)
        q = m[3]
        if q not in QUAL:
            raise ValueError(f'和音として解釈できない: {text}')
        acc = {'#': 1, 'b': -1, '': 0}
        self.name = text
        self.root = (PC[m[1]] + acc[m[2]]) % 12
        self.tones = [(self.root + i) % 12 for i in QUAL[q]]
        self.bass = (PC[m[4]] + acc[m[5] or '']) % 12 if m[4] else self.root


def near(pc, ref):
    """音名 pc のうち、ref に最も近い高さを返す。"""
    d = (pc - ref) % 12
    return ref + (d - 12 if d > 6 else d)


def above(pc, lo):
    return lo + (pc - lo) % 12


class Prog:
    """和音の進行。'D:4 Bm7:2 A/C#:2 |' のように書く。"""

    def __init__(self, text, meter, at=0):
        self.items = []
        t, d = Fraction(0), Fraction(meter).limit_denominator(64)
        for tok in text.split():
            if tok == '|':
                assert t % Fraction(meter).limit_denominator(64) == 0, f'小節線の位置が合わない: {text} （{float(t)}拍）'
                continue
            name, _, dur = tok.partition(':')
            d = Fraction(dur) if dur else d
            self.items.append((float(at + t), float(d), Chord(name)))
            t += d
        self.at, self.len = at, float(t)

    def chord(self, beat):
        for b, d, c in self.items:
            if b - 1e-6 <= beat < b + d - 1e-6:
                return c
        return self.items[-1][2]

    def voices(self, lo, hi, n, start=None, skip_root=False):
        """n 声の和声を、前の和音から最小の動きで連結する。"""
        out, prev = [], None
        for b, d, c in self.items:
            pcs = list(dict.fromkeys(c.tones))
            if len(pcs) > n:
                # 5度、根音の順に省略する
                for x in ((c.root + 7) % 12, c.root):
                    if len(pcs) > n and x in pcs:
                        pcs.remove(x)
                pcs = pcs[:n]
            elif skip_root and len(pcs) > n:
                pcs.remove(c.root)
            cand = [p for p in range(lo, hi + 1) if p % 12 in pcs]
            if len(cand) < n:    # 音域が狭い場合は、省略した音も使用し、それでも不足する場合は音域を広げる
                cand = [p for p in range(lo, hi + 1) if p % 12 in c.tones]
            w = 0
            while len(cand) < n:
                w += 1
                cand = [p for p in range(lo - w, hi + w + 1) if p % 12 in c.tones]
            best, score = None, 1e9
            mid = prev or start or [lo + (hi - lo) * (i + 0.5) / n for i in range(n)]

            def go(i, last, cur, s):
                nonlocal best, score
                if s >= score:
                    return
                if i == n:
                    miss = len(set(pcs) - {p % 12 for p in cur})
                    s += miss * 9
                    if s < score:
                        best, score = list(cur), s
                    return
                for p in cand:
                    if p <= last:
                        continue
                    if last > 0 and p - last > 12:
                        break
                    e = abs(p - mid[i])
                    if e > 9:
                        continue
                    go(i + 1, p, cur + [p], s + e ** 1.15 + (1.5 if last > 0 and p - last < 2 else 0) + (2 if last > 0 and p - last < 3 and p < 52 else 0))
            go(0, 0, [], 0)
            if best is None:
                best = sorted(above(pcs[i % len(pcs)], lo + int((hi - lo) * i / n)) for i in range(n))
            out.append((b, d, best))
            prev = best
        return out


class Part:
    def __init__(self, song, name, layers, mix, pan, width, send, eq, legato, human, gate, short, swell, strum, attack, release, comp, delay, fx, unison, spread):
        self.song, self.name, self.mix, self.pan, self.width, self.send, self.eq = song, name, mix, pan, width, send, eq
        self.legato, self.human, self.gate, self.short, self.swell, self.strum = legato, human, gate, short, swell, strum
        self.attack, self.release, self.comp, self.delay, self.fx, self.unison, self.spread = attack, release, comp, delay, fx, unison, spread
        self.layers = [(l, 0, 0) if isinstance(l, (str, type(None))) else (tuple(l) + (0, 0))[:3] for l in ([layers] if isinstance(layers, (str, type(None))) else layers)]
        self.notes = []
        self.curve = []

    def add(self, beat, dur, pitch, vel=80, short=False, tie=False):
        self.notes.append(dict(b=float(beat), d=float(dur), p=midi(pitch), v=float(vel), s=short, tie=tie))
        return self

    def play(self, text, at=0, vel=80, up=0, times=1, gate=None):
        """音符の列を書く。'd4:1.5 a4:.5 | b4:1 r f#4' のように、長さは拍で書き、省略時は直前と同じとする。

        '!' は強調、「'」は短く切る音、'_' は直前の音の延長、'+' は和音、'@80' は以後の強さを表す。
        """
        meter = Fraction(self.song.meter).limit_denominator(64)
        t = Fraction(0)
        for _ in range(times):
            d = Fraction(1)
            v = vel
            for tok in text.split():
                if tok == '|':
                    if t % meter:
                        raise ValueError(f'{self.song.name}/{self.name}: 小節線の位置が合わない（{float(t)}拍）: {text}')
                    continue
                if tok[0] == '@':
                    v = float(tok[1:])
                    continue
                n, _, dur = tok.partition(':')
                n, dur = n + ''.join(c for c in dur if c in "!'"), dur.strip("!'")
                if dur:
                    d = Fraction(dur)
                acc = 14 * n.count('!')
                s = "'" in n
                n = n.replace('!', '').replace("'", '')
                if n == '_':
                    i = len(self.notes) - 1
                    end = self.notes[i]['b'] + self.notes[i]['d']
                    while i >= 0 and abs(self.notes[i]['b'] + self.notes[i]['d'] - end) < 1e-6 and self.notes[i]['b'] == self.notes[-1]['b']:
                        self.notes[i]['d'] += float(d)
                        i -= 1
                elif n != 'r':
                    for k, q in enumerate(n.split('+')):
                        self.notes.append(dict(b=float(at + t), d=float(d), p=midi(q) + up, v=min(127, v + acc), s=s, tie=False, k=k, gate=gate))
                t += d
        self.end = float(at + t)
        return self

    def pad(self, prog, lo, hi, n, vel=70, voices=None, start=None):
        """和音の進行を、保続する和声として書く。共通する音は、次の和音まで延ばす。"""
        rows = prog.voices(midi(lo), midi(hi), n, start=start and [midi(x) for x in start])
        for i in (range(n) if voices is None else voices):
            cur = None
            for b, d, v in rows:
                if cur and cur[2] == v[i] and cur[1] < 8:
                    cur[1] += d
                else:
                    if cur:
                        self.add(cur[0], cur[1], cur[2], vel)
                    cur = [b, d, v[i]]
            self.add(cur[0], cur[1], cur[2], vel)
        return rows

    def bass(self, prog, lo, pattern='1:1', vel=80, hold=False):
        """低音を書く。pattern は、和音ごとに繰り返す（度数:長さ）の列とする。1は低音、5は5度、8は1オクターブ上を表す。"""
        lo = midi(lo)
        for b, d, c in prog.items:
            base = above(c.bass, lo)
            fifth = above((c.root + 7) % 12, base) if c.bass == c.root and (c.root + 7) % 12 in c.tones else above(c.tones[2], base)
            m = {'1': base, '5': fifth, '8': base + 12, '3': above(c.tones[1], base), '-5': fifth - 12}
            t, toks = 0.0, pattern.split()
            i = 0
            while t < d - 1e-6:
                n, _, x = toks[i % len(toks)].partition(':')
                n, x = n + ''.join(c for c in x if c in "!'"), x.strip("!'")
                x = min(float(Fraction(x)), d - t)
                acc = 12 * n.count('!')
                s = "'" in n
                n = n.replace('!', '').replace("'", '')
                if n != 'r':
                    self.add(b + t, x, m[n], vel + acc, s)
                t += x
                i += 1
        return self

    def arp(self, prog, lo, hi, pattern, step, vel=70, dur=None, accent=(), n=None, start=None):
        """分散和音を書く。pattern は、和音の構成音を下から数えた番号の列とする。音は、和音が変わる位置で止める。"""
        lo, hi = midi(lo), midi(hi)
        k = 0
        for b, d, c in prog.items:
            cand = [p for p in range(lo, hi + 1) if p % 12 in c.tones]
            t, i = 0.0, 0
            while t < d - 1e-6:
                q = pattern[i % len(pattern)]
                if q is not None:
                    for z in (q if isinstance(q, tuple) else (q,)):
                        self.add(b + t, min(dur or step, d - t), cand[min(z, len(cand) - 1)], vel + (12 if i % len(pattern) in accent else 0))
                t += step
                i += 1
                k += 1
        return self

    def hit(self, piece, pattern, at=0, step=0.25, times=1, vel=0, choke=None):
        """打楽器を書く。1文字を1つの刻みとし、X=強く、x=普通、o=弱く、-=ごく弱く、.=休みとする。空白と | は読み飛ばす。"""
        lev = {'X': 116, 'x': 94, 'o': 68, '-': 40}
        t = 0
        for ch in pattern.replace(' ', '').replace('|', '') * times:
            if ch != '.':
                self.notes.append(dict(b=float(at + t * step), d=4.0, p=60, v=float(max(5, min(127, lev[ch] + vel))), s=False, tie=False, piece=piece, choke=choke))
            t += 1
        self.end = float(at + t * step)
        return self

    def dyn(self, *points):
        """音量の変化を、（拍, dB）の列で書く。"""
        self.curve += list(points)
        return self


class Song:
    def __init__(self, name, title, bpm, meter=4, intro=0, length=None, hall=2.2, lufs=-17.0, loop=True, dark=0.0, wet=0.0, tone='soft', match=0.7):
        self.name, self.title, self.bpm, self.meter, self.intro, self.length = name, title, bpm, meter, intro, length
        self.hall, self.lufs, self.loop, self.dark, self.wet, self.tone, self.match = hall, lufs, loop, dark, wet, tone, match
        self.parts = []
        self.chords = Prog('', meter)
        self.melody = self.quiet = ()
        self.tempi = [(0.0, float(bpm))]

    def bar(self, n, beat=0):
        return n * self.meter + beat

    def tempo(self, *points):
        """速度の変化を、（拍, BPM）の列で書く。各点の間は直線的に変化する。"""
        self.tempi = sorted(points)

    def part(self, name, layers, mix=-6.0, pan=0.0, width=1.0, send=-12.0, eq=(), legato=False, human=0.006, gate=1.0, short=None, swell=0.0, strum=0.0,
             attack=None, release=None, comp=None, delay=0.0, fx=None, unison=1, spread=6.0):
        """パートを加える。mix は、そのパートが鳴っている間の音量（LU、曲ごとの基準との差）とし、書き出し時に測定して合わせる。"""
        p = Part(self, name, layers, mix, pan, width, send, eq, legato, human, gate, short, swell, strum, attack, release, comp, delay, fx, unison, spread)
        self.parts.append(p)
        return p

    def prog(self, text, at=0):
        """和音の進行を作成し、不協和の点検に使用する一覧へも加える。"""
        p = Prog(text, self.meter, at)
        self.chords.items = sorted(self.chords.items + p.items, key=lambda i: i[0])
        return p

    def free(self, beat, pitch):
        """その拍に鳴っている他のパートの音と、半音でぶつからないかを返す。"""
        return not any(n['b'] - 0.5 < beat < n['b'] + n['d'] and not n.get('piece') and (n['p'] + p.layers[0][2] - pitch) % 12 in (1, 11) for p in self.parts for n in p.notes)

    def build_clock(self):
        n = int((self.intro + self.length * 2 + 64) * 48)
        beats = np.arange(n + 1) / 48
        bpm = np.interp(beats, [b for b, _ in self.tempi], [t for _, t in self.tempi])
        sec = np.concatenate([[0], np.cumsum(60 / ((bpm[1:] + bpm[:-1]) / 2) / 48)])
        return lambda b: float(np.interp(b, beats, sec))

    def plan(self):
        """各音の開始位置（サンプル）を決める。ループの2周目は、1周目と完全に同じ演奏とする。"""
        clock = self.build_clock()
        start, end = clock(self.intro), clock(self.intro + self.length)
        loop = int(round((end - start) * SR))
        return clock, start, end, loop

    def render(self, only=None, jobs=4):
        clock, start, end, loop = self.plan()
        total = int((PRE + end + (TAIL + POST if self.loop else TAIL)) * SR)
        todo = [p for p in self.parts if not only or p.name in only]
        if jobs > 1:
            with multiprocessing.get_context('fork').Pool(jobs) as pool:
                pool.map(self.stem_file, [self.parts.index(p) for p in sorted(todo, key=lambda p: -len(p.notes) * len(p.layers) * p.unison)], chunksize=1)
        dry = np.zeros((total, 2), np.float32)
        wet = np.zeros((total, 2), np.float32)
        self.stems = {}
        meter = pyloudnorm.Meter(SR)
        for p in todo:
            x = np.load(self.stem_file(self.parts.index(p)))
            x = strip(x, p)
            lu = meter.integrated_loudness(x.astype(np.float64))
            if not np.isfinite(lu):
                raise ValueError(f'{self.name}/{p.name}: 音がない')
            x *= np.float32(10 ** ((-20 + p.mix - lu) / 20))
            self.stems[p.name] = (p.mix, float(-20 + p.mix - lu))
            dry += x
            if p.send > -60:
                wet += x * np.float32(10 ** (p.send / 20))
        rev = reverb(wet, self.hall, self.dark) * np.float32(10 ** (self.wet / 20))
        self.stems['(reverb)'] = (float(meter.integrated_loudness(rev.astype(np.float64)) + 20), 0.0)
        self.loop_samples = loop
        return self.master(dry + rev, start, end)

    def stem_file(self, i):
        """1パートを、音色の補正前の状態で書き出す。内容が変わらない場合は、前回の結果を使用する。"""
        p = self.parts[i]
        clock, start, end, loop = self.plan()
        total = int((PRE + end + (TAIL + POST if self.loop else TAIL)) * SR)
        sig = json.dumps([p.notes, p.layers, p.legato, p.human, p.gate, p.short, p.swell, p.strum, p.attack, p.release, p.delay, p.unison, p.spread, p.curve,
                          self.tempi, self.intro, self.length, self.loop, VERSION], default=float)
        d = os.path.join(CACHE, 'stems')
        os.makedirs(d, exist_ok=True)
        path = os.path.join(d, f'{self.name}-{p.name}')
        h = hashlib.sha1(sig.encode()).hexdigest()
        if not (os.path.exists(path + '.npy') and os.path.exists(path + '.txt') and open(path + '.txt').read() == h):
            np.save(path + '.npy', self.render_part(p, clock, end, loop, total))
            open(path + '.txt', 'w').write(h)
        return path + '.npy'

    def render_part(self, p, clock, end, loop, total):
        buf = np.zeros((total, 2), np.float32)
        notes = sorted(p.notes, key=lambda n: (n['b'], n['p']))
        ends = {}
        for n in notes:
            ends.setdefault(round(n['b'] + n['d'], 3), []).append(n)
        rrs = {}
        for li, (inst, lg, up) in enumerate(p.layers):
            main = bank.get(inst) if inst else None
            short = bank.get(p.short) if p.short else None
            for i, n in enumerate(notes):
                rnd = random.Random(f'{self.name}|{p.name}|{li}|{i}')
                t0 = clock(n['b'])
                secs = clock(n['b'] + n['d']) - t0
                if t0 >= end - 1e-6:
                    raise ValueError(f'{self.name}/{p.name}: 曲の終わりより後に音がある（{n["b"]}拍）')
                ins, leg = bank.get(n['piece']) if n.get('piece') else main, False
                if n.get('piece'):
                    secs = 20.0
                    if n.get('choke'):
                        after = [q['b'] for q in notes if q.get('choke') == n['choke'] and q['b'] > n['b'] + 1e-6]
                        if after:
                            secs = clock(min(after)) - t0
                if n['s']:
                    if short:
                        ins = short
                    else:
                        secs *= 0.45
                prev = [q for q in ends.get(round(n['b'], 3), []) if q is not n and not q['s']]
                if p.legato and not n['s'] and prev:
                    leg = any(q['p'] != n['p'] and abs(q['p'] - n['p']) <= 12 for q in prev)
                g = n.get('gate') or p.gate
                nxt = any(abs(q['b'] - (n['b'] + n['d'])) < 1e-3 for q in notes) if p.legato else False
                secs2 = secs * g if not (p.legato and nxt) else secs + 0.02
                if p.legato and nxt and any(q['p'] == n['p'] and abs(q['b'] - (n['b'] + n['d'])) < 1e-3 for q in notes):
                    secs2 = secs * 0.93
                rel = p.release
                if p.legato and nxt and rel is None and ins.sustain:
                    rel = 0.16
                key = (ins.name, int(n['p']))
                vel = max(6, min(127, n['v'] + rnd.gauss(0, 3)))
                for u in range(p.unison):
                    # 同じ旋律を複数人で演奏する場合は、音程、時間、位置をわずかにずらす
                    rr = rrs[key] = rrs.get(key, rnd.randrange(4)) + 1
                    seat = random.Random(f'{self.name}|{p.name}|{li}|{u}')
                    det = rnd.gauss(0, 2.5) + (seat.uniform(-1, 1) * p.spread if p.unison > 1 else 0)
                    y, lead = ins.note(n['p'] + up, vel, max(secs2, 0.03), rr=rr, rnd=rnd.random(), legato=leg, detune=det, attack=p.attack if not leg else None, release=rel, swell=p.swell if secs > 0.7 else 0.0)
                    y *= np.float32(10 ** ((lg - 10 * np.log10(p.unison)) / 20))
                    late = max(-0.02, min(0.02, rnd.gauss(0, p.human)))
                    if p.unison > 1:
                        late += seat.uniform(0, 0.02) + rnd.gauss(0, 0.006)
                        w = (seat.uniform(-0.8, 0.8) + 1) * np.pi / 4
                        y *= np.array([np.cos(w), np.sin(w)], np.float32) * np.float32(np.sqrt(2))
                    a = int(round((t0 + late - lead + n.get('k', 0) * p.strum + PRE + p.delay) * SR))
                    for off in ((0, loop) if self.loop and n['b'] >= self.intro - 1e-6 else (0,)):
                        s = a + off
                        c = max(0, -s)
                        m = min(len(y) - c, total - s - c)
                        if m > 0:
                            buf[s + c:s + c + m] += y[c:c + m]
        if p.curve:
            # 2周目の音量の変化も、1周目と同じとする
            pts = sorted(p.curve)
            t = (np.arange(0, total, 480)) / SR - PRE
            st = clock(self.intro)
            lp = loop / SR
            if self.loop:
                t = np.where(t >= st + lp, t - lp, t)
            g = np.interp(t, [clock(b) for b, _ in pts], [d for _, d in pts])
            buf *= (10 ** (np.interp(np.arange(total), np.arange(0, total, 480), g) / 20))[:, None].astype(np.float32)
        return buf

    def master(self, x, start, end):
        x = eq(x, [('hp', 28), ('hp', 24)])
        x = balance(x, slice(int((PRE + start) * SR), int((PRE + end) * SR)), self.tone, self.match)
        meter = pyloudnorm.Meter(SR)
        body = slice(int((PRE + start) * SR), int((PRE + end) * SR))
        x = x * 10 ** ((-19 - meter.integrated_loudness(x[body].astype(np.float64))) / 20)
        x = compress(x.astype(np.float32), -20.0, 1.6, 0.03, 0.25)
        for _ in range(3):
            now = meter.integrated_loudness(x[body].astype(np.float64))
            x = limit(x * np.float32(10 ** ((self.lufs - now) / 20)), -1.5)
        if not self.loop:
            n = int(1.5 * SR)
            x[-n:] *= np.linspace(1, 0, n)[:, None] ** 2
            return x, None
        return x, (PRE + start + TAIL, PRE + start + TAIL + self.loop_samples / SR)


def biquad(kind, f, g=0.0, q=0.707):
    w = 2 * np.pi * f / SR
    a = np.sin(w) / (2 * q)
    c = np.cos(w)
    A = 10 ** (g / 40)
    if kind == 'hp':
        b, d = [(1 + c) / 2, -(1 + c), (1 + c) / 2], [1 + a, -2 * c, 1 - a]
    elif kind == 'lp':
        b, d = [(1 - c) / 2, 1 - c, (1 - c) / 2], [1 + a, -2 * c, 1 - a]
    elif kind == 'pk':
        b, d = [1 + a * A, -2 * c, 1 - a * A], [1 + a / A, -2 * c, 1 - a / A]
    elif kind == 'ls':
        s = 2 * np.sqrt(A) * a
        b = [A * ((A + 1) - (A - 1) * c + s), 2 * A * ((A - 1) - (A + 1) * c), A * ((A + 1) - (A - 1) * c - s)]
        d = [(A + 1) + (A - 1) * c + s, -2 * ((A - 1) + (A + 1) * c), (A + 1) + (A - 1) * c - s]
    elif kind == 'hs':
        s = 2 * np.sqrt(A) * a
        b = [A * ((A + 1) + (A - 1) * c + s), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - s)]
        d = [(A + 1) - (A - 1) * c + s, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - s]
    return np.array([*b, *d]) / d[0]


def eq(x, bands):
    if not bands:
        return x
    return sg.sosfilt(np.array([biquad(*b) for b in bands]), x, axis=0).astype(np.float32)


# 帯域ごとの音量の目安（31Hzから16kHzまでの各オクターブ、全体との差、dB）
TONE = {
    'soft': (-24, -12, -7, -5.5, -6.5, -9, -13, -17, -23, -33),
    'full': (-18, -8.5, -6.5, -6.5, -7.5, -9, -12, -15, -20, -29),
    'drive': (-17, -7, -6.5, -8, -8.5, -9, -10.5, -13, -17, -25),
}


def octaves(x):
    f, p = sg.welch(x.mean(1), SR, nperseg=16384)
    b = np.array([p[(f >= c / 2 ** .5) & (f < c * 2 ** .5)].sum() for c in CENTER]) + 1e-15
    return 10 * np.log10(b / b.sum())


CENTER = (31.5, 63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000)


def balance(x, body, tone, amount):
    """帯域ごとの音量を測定し、目安との差を、緩やかな曲線で amount の割合だけ補正する。"""
    g = np.clip((np.array(TONE[tone]) - octaves(x[body])) * amount, -5, 6)
    f = np.fft.rfftfreq(8192, 1 / SR)
    h = np.interp(np.log2(np.maximum(f, 10)), np.log2(CENTER), g)
    k = np.fft.irfft(10 ** (h / 20), 8192)
    k = np.roll(k, 2048)[:4097] * np.hanning(4097)
    return np.stack([sg.oaconvolve(x[:, c], k)[2048:2048 + len(x)] for c in (0, 1)], 1).astype(np.float32)


def strip(x, p):
    """音色の補正、左右の広がり、定位を整える。"""
    x = eq(x, p.eq)
    if p.fx:
        x = p.fx(x)
    if p.comp:
        # 圧縮の働く位置を録音の大きさに左右されないように、平均の音量を -20 LUFS に合わせてから圧縮する
        x = compress(x * np.float32(10 ** ((-20 - pyloudnorm.Meter(SR).integrated_loudness(x.astype(np.float64))) / 20)), *p.comp)
    m, s = (x[:, 0] + x[:, 1]) / 2, (x[:, 0] - x[:, 1]) / 2 * p.width
    a = (p.pan + 1) * np.pi / 4
    l, r = np.cos(a) * np.sqrt(2), np.sin(a) * np.sqrt(2)
    return np.stack([(m + s) * l, (m - s) * r], 1).astype(np.float32)


@njit(cache=True)
def _gain(lv, thr, ratio, att, rel):
    g = np.zeros(len(lv), np.float32)
    s = 0.0
    for i in range(len(lv)):
        o = max(0.0, lv[i] - thr) * (1 - 1 / ratio)
        k = att if o > s else rel
        s = o + (s - o) * k
        g[i] = -s
    return g


def compress(x, thr, ratio, att=0.01, rel=0.15, makeup=0.0):
    hop = 32
    n = len(x) // hop
    p = (x[:n * hop] ** 2).mean(1).reshape(n, hop).mean(1)
    k = np.exp(-hop / SR / 0.01)
    p = sg.lfilter([1 - k], [1, -k], p)
    lv = 10 * np.log10(p + 1e-12)
    g = _gain(lv, thr, ratio, np.exp(-hop / SR / att), np.exp(-hop / SR / rel))
    g = np.interp(np.arange(len(x)), np.arange(n) * hop + hop / 2, g)
    return (x * 10 ** ((g + makeup) / 20)[:, None]).astype(np.float32)


def limit(x, ceil_db):
    """先読みのある最大値の制限。4倍の細かさで測定した値（トゥルーピーク）を基準とする。"""
    c = 10 ** (ceil_db / 20)
    n = len(x)
    pk = np.zeros(n, np.float32)
    block = 1 << 18
    for s in range(0, n, block):
        a, b = max(0, s - 64), min(n, s + block + 64)
        u = np.abs(sg.resample_poly(x[a:b], 4, 1, axis=0)).max(1)
        u = u[:(b - a) * 4].reshape(-1, 4).max(1)
        m = min(n, s + block)
        pk[s:m] = u[s - a:s - a + (m - s)]
    need = np.minimum(1.0, c / np.maximum(pk, 1e-9))
    look = int(0.004 * SR)
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    g = minimum_filter1d(need, 2 * look + 1)
    g = _release(g.astype(np.float64), np.exp(-1 / SR / 0.12))
    g = uniform_filter1d(g, look)
    return (x * np.minimum(g, 1)[:, None]).astype(np.float32)


@njit(cache=True)
def _release(g, k):
    out = np.empty_like(g)
    s = 1.0
    for i in range(len(g)):
        s = g[i] if g[i] < s else g[i] + (s - g[i]) * k
        out[i] = s
    return out


_ir = {}


def hall_ir(rt, dark):
    """音楽堂の残響を合成する。帯域ごとに減衰の速さを変えた雑音に、初期の反射を加える。"""
    if (rt, dark) in _ir:
        return _ir[rt, dark]
    rng = np.random.default_rng(20261229)
    n = int(rt * 1.35 * SR)
    t = np.arange(n) / SR
    out = np.zeros((n, 2))
    edges = [0, 180, 400, 900, 2000, 4200, 8000, 16000]
    ratio = [1.05, 1.15, 1.08, 1.0, 0.82, 0.55, 0.3]
    lev = [-5, -1, 0, 0, -1.5, -5, -13]
    for i, (a, b) in enumerate(zip(edges, edges[1:])):
        z = rng.standard_normal((n, 2))
        # 低い帯域は、左右の相関を残して、低音の定位を保つ
        k = max(0.0, 0.6 - i * 0.25)
        z = np.stack([z[:, 0], k * z[:, 0] + np.sqrt(1 - k * k) * z[:, 1]], 1)
        sos = sg.butter(3, b, 'low', fs=SR, output='sos') if a == 0 else sg.butter(3, [a, min(b, 20000)], 'band', fs=SR, output='sos')
        z = sg.sosfilt(sos, z, axis=0)
        z /= np.sqrt((z ** 2).mean())
        z *= np.sqrt((b - a) / 16000)
        r = rt * ratio[i] * (1 - dark * 0.12 * max(0, i - 3))
        out += z * (10 ** (-3 * t / r))[:, None] * 10 ** ((lev[i] - dark * max(0, i - 3) * 2) / 20)
    up = np.clip(t / 0.045, 0, 1) ** 1.2
    out *= up[:, None]
    # 中音域（250Hzから2kHz）を通した際に、音量が変わらない大きさとする
    h = np.abs(np.fft.rfft(out, axis=0)) ** 2
    k = len(h) / (SR / 2)
    out /= np.sqrt(h[int(250 * k):int(2000 * k)].mean())
    for d, g, pan in [(0.011, .5, -.6), (0.017, .45, .7), (0.023, .4, .1), (0.029, .36, -.8), (0.037, .33, .5), (0.043, .3, -.2), (0.053, .26, .85), (0.061, .22, -.5), (0.071, .2, .3)]:
        i = int(d * SR)
        h = sg.firwin(63, 6500, fs=SR) * g * 0.35
        out[i:i + 63, 0] += h * np.cos((pan + 1) * np.pi / 4)
        out[i:i + 63, 1] += h * np.sin((pan + 1) * np.pi / 4)
    pre = int(0.018 * SR)
    out = np.concatenate([np.zeros((pre, 2)), out])
    m = int(0.2 * SR)
    out[-m:] *= np.linspace(1, 0, m)[:, None]
    _ir[rt, dark] = out.astype(np.float32)
    return _ir[rt, dark]


def reverb(x, rt, dark):
    ir = hall_ir(rt, dark)
    # 左右をわずかに混ぜ、片側の楽器の残響も両側から返す
    a = np.stack([x[:, 0] * 0.8 + x[:, 1] * 0.35, x[:, 1] * 0.8 + x[:, 0] * 0.35], 1)
    a = eq(a, [('hp', 130), ('hs', 7000, -2)])
    y = np.stack([sg.oaconvolve(a[:, c], ir[:, c])[:len(x)] for c in (0, 1)], 1)
    return y.astype(np.float32)


def amp(drive=26.0, tone=0.0):
    """電気ギターの増幅器と箱鳴りを模す。4倍の細かさで歪ませ、折り返し雑音を抑える。"""
    return partial(_amp, drive=drive, tone=tone)


def _amp(x, drive, tone):
    x = eq(x, [('hp', 110), ('pk', 750, 5, 0.6)])
    ref = np.sqrt(np.mean(x[np.abs(x).max(1) > 1e-4] ** 2) + 1e-12)
    out = np.zeros_like(x)
    block, pad = 1 << 19, 256
    g = 10 ** (drive / 20) * 0.18 / ref
    for s in range(0, len(x), block):
        a, b = max(0, s - pad), min(len(x), s + block + pad)
        u = sg.resample_poly(x[a:b] * g, 4, 1, axis=0)
        u = np.tanh(u + 0.12) - np.tanh(0.12)
        u = np.tanh(1.6 * u) * 0.8
        v = sg.resample_poly(u, 1, 4, axis=0)
        m = min(len(x), s + block) - s
        out[s:s + m] = v[s - a:s - a + m]
    return eq(out, [('hp', 85), ('hp', 85), ('pk', 130, 2, 1.0), ('pk', 420, -3, 0.9), ('pk', 2600, 4 + tone, 0.9), ('lp', 5200, 0, 0.8), ('lp', 6200, 0, 0.6)])
