"""曲で使用する音源の一覧。すべて CC0（著作権の放棄）で公開されている録音である。取得元は README.md に記載する。"""
import functools
import os
import re

import sampler

ROOT = os.path.expanduser(os.environ.get('XA_SAMPLES', '~/xa-samples'))
VSCO = f'{ROOT}/sgossner/vsco-2-ce'
VCSL = f'{ROOT}/sgossner/vcsl'
KARO = f'{ROOT}/sfzinstruments'
META = f'{ROOT}/facebookincubator/meta-open-sound/systems/instruments'


def vsco(file, sustain=False, **kw):
    rs = sampler.parse_sfz(f'{ROOT}/vsco-sfz/{file}.sfz', VSCO)
    return sampler.Instrument('vsco_' + file, rs, sustain=sustain, **kw)


def vcsl(name, path, pattern='.*', **kw):
    return sampler.folder('vcsl_' + name, f'{VCSL}/{path}', pattern, **kw)


STR = 'Chordophones/Composite Chordophones'
ZIT = 'Chordophones/Zithers'
EDGE = 'Aerophones/Edge-blown Aerophones'
IDI = 'Idiophones/Struck Idiophones'

MAKE = {
    'violins': lambda: vsco('ViolinEnsSusVib', True, release=0.35),
    'violas': lambda: vsco('ViolaEnsSusVib', True, release=0.4),
    'cellos': lambda: vsco('CelloEnsSusVib', True, release=0.45),
    'basses': lambda: vsco('ContrabassSusVB', True, release=0.45),
    'violins.spic': lambda: vsco('ViolinEnsSpic', release=0.5),
    'violas.spic': lambda: vsco('ViolaEnsSpic', release=0.5),
    'cellos.spic': lambda: vsco('CelloEnsSpic', release=0.6),
    'basses.spic': lambda: vsco('ContrabassSpic', release=0.6),
    'violins.pizz': lambda: vsco('ViolinEnsPizz', release=1.0),
    'violas.pizz': lambda: vsco('ViolaEnsPizz', release=1.0),
    'cellos.pizz': lambda: vsco('CelloEnsPizz', release=1.4),
    'basses.pizz': lambda: vsco('ContrabassPizz', release=1.6),
    'violins.trem': lambda: vsco('ViolinEnsTrem', True, release=0.35),
    'violas.trem': lambda: vsco('ViolaEnsTrem', True, release=0.35),
    'cellos.trem': lambda: vsco('CelloEnsTrem', True, release=0.4),
    'violin': lambda: vsco('SViolinVib', True, release=0.25),
    'violin.spic': lambda: vsco('SViolinSpic', release=0.4),
    'cello': lambda: sampler.folder('karo_cello', f'{KARO}/karoryfer-bigcat.cello/Samples', r'^sus/', sustain=True, release=0.3),
    'flute': lambda: vsco('FluteSusVib', True, release=0.2, flat=8),
    'flute.exp': lambda: vsco('FluteExpVib', True, release=0.25, flat=10),
    'flute.stac': lambda: vsco('FluteStac', release=0.3),
    'piccolo': lambda: vsco('PiccoloSus', True, release=0.2, flat=8),
    'oboe': lambda: vsco('OboeSusVib', True, release=0.2, flat=8),
    'clarinet': lambda: vsco('ClarinetSus', True, release=0.2, flat=8),
    'clarinet.stac': lambda: vsco('ClarinetStac', release=0.3),
    'bassoon': lambda: vsco('BassoonVib', True, release=0.2, flat=8),
    'bassoon.stac': lambda: vsco('BassoonStac', release=0.3),
    'horn': lambda: vsco('FHornSus', True, release=0.3, flat=8),
    'horn.stac': lambda: vsco('FHornStac', release=0.5),
    'trumpet': lambda: vsco('TrumpetSus', True, release=0.2, flat=6),
    'trumpet.stac': lambda: vsco('TrumpetStac', release=0.4),
    'trombone': lambda: vsco('TromboneSus', True, release=0.25, flat=6),
    'trombone.stac': lambda: vsco('TromboneStac', release=0.4),
    'tuba': lambda: vsco('TubaSus', True, release=0.3, flat=6),
    'tuba.stac': lambda: vsco('TubaStac', release=0.4),
    'timpani': lambda: timpani('Timpani', release=1.6),
    'timpani.roll': lambda: timpani('TimpaniRolls', sustain=True, release=0.5, flat=0),
    'xylophone': lambda: vsco('Xylophone', release=1.0),
    'harp': lambda: vcsl('harp', f'{STR}/Concert Harp', release=2.5),
    'folkharp': lambda: vcsl('folkharp', f'{STR}/Folk Harp', release=2.5),
    'strumstick': lambda: vcsl('strumstick', f'{STR}/Strumstick/Finger', release=1.2),
    'piano': lambda: vcsl('steinway', f'{ZIT}/Grand Piano, Steinway B/Sus', release=0.5, tune=False),
    'kawai': lambda: vcsl('kawai', f'{ZIT}/Grand Piano, Kawai/Sustains', release=0.5, tune=False),
    'harpsichord': lambda: vcsl('harpsi_fr', f'{ZIT}/Harpsichord, French/Sustains', release=0.3),
    'psaltery': lambda: vcsl('psaltery', f'{ZIT}/Psaltery, Bowed and Plucked/Pluck', release=2.5),
    'psaltery.bow': lambda: vcsl('psaltery_bow', f'{ZIT}/Psaltery, Bowed and Plucked/LongBow', sustain=True, release=1.2),
    'dantranh': lambda: vcsl('dantranh', f'{ZIT}/Dan Tranh/Normal', release=1.5),
    'vibraphone': lambda: vcsl('vibes', f'{IDI}/Vibraphone/Soft Mallets', release=2.5),
    'vibraphone.bow': lambda: vcsl('vibes_bow', f'{IDI}/Vibraphone/Bowed', sustain=True, release=1.5, flat=8),
    'glockenspiel': lambda: vcsl('glock', f'{IDI}/Glockenspiel', release=2.0),
    'marimba': lambda: vcsl('marimba', f'{IDI}/Marimba', release=1.0),
    'chimes': lambda: vcsl('handchimes', f'{IDI}/Hand Chimes', release=2.5),
    'bells': lambda: vcsl('tubular', f'{IDI}/Tubular Bells 1', release=4.0, partial=2),
    'kalimba': lambda: vcsl('kalimba', 'Idiophones/Plucked Idiophones/Kalimba, Kenya', release=1.0),
    'glasses': lambda: vcsl('glasses', 'Idiophones/Friction Idiophones/Wine Glasses/Sustains/Slow', sustain=True, release=1.5, flat=8),
    'recorder': lambda: vcsl('altrec', f'{EDGE}/Baroque Alto Recorder/SusVib', sustain=True, release=0.15, flat=8),
    'recorder.stac': lambda: vcsl('altrec_st', f'{EDGE}/Baroque Alto Recorder/Staccato', release=0.2),
    'ocarina': lambda: vcsl('ocarina', f'{EDGE}/Ocarina, Typical/Sustains/SusVib', sustain=True, release=0.15, flat=8),
    'organ': lambda: vsco('OrganQuiet', True, release=0.5, flat=0),
    'organ.loud': lambda: vsco('OrganLoud', True, release=0.5, flat=0),
    'organ.pedal': lambda: vsco('OrganQuietPedal', True, release=0.6, flat=0),
    'renorgan': lambda: vcsl('renorgan', f"{EDGE}/Renaissance Organ/8'", sustain=True, release=0.4, flat=0),
    'voice': lambda: sampler.folder('voice', f'{KARO}/legato_vocal_tutorial/Samples/vowel_sustain', sustain=True, release=0.35, flat=10),
    'nylon': lambda: meta('nylon', 'meta-nylon-guitar', '(StringLowE.*_(E2|F2|Fs2|G2|Gs2)_|StringA_.*_(A2|As2|B2|C3|Cs3)_|StringD_.*_(D3|Ds3|E3|F3|Fs3)_|StringG_.*_(G3|Gs3|A3|As3)_|StringB_.*_(B3|C4|Cs4|D4|Ds4)_|StringHighE_)', release=0.8),
    'steel': lambda: meta('steel', 'meta-steel-guitar', '(StringLowE.*_(E2|F2|Fs2|G2|Gs2)_|StringA_.*_(A2|As2|B2|C3|Cs3)_|StringD_.*_(D3|Ds3|E3|F3|Fs3)_|StringG_.*_(G3|Gs3|A3|As3)_|StringB_.*_(B3|C4|Cs4|D4|Ds4)_|StringHighE_)', release=0.8),
    'bass': lambda: meta('ebass', 'meta-electric-bass', 'Finger', release=0.15),
    'bass.pick': lambda: meta('ebassp', 'meta-electric-bass', 'Pick', release=0.12),
    'eguitar': lambda: sampler.folder('emily', f'{KARO}/karoryfer.emilyguitar/notes', release=0.12),
}


# 打面を叩いたときに最も強く響く部分音の高さを測定した値
TIMP = {1: 41.47, 2: 46.80, 3: 49.49, 4: 52.44, 5: 54.59}


def timpani(file, **kw):
    rs = sampler.parse_sfz(f'{ROOT}/vsco-sfz/{file}.sfz', VSCO)
    ins = sampler.Instrument('vsco_' + file, rs, tune=False, pitched=False, **kw)
    ins.pitched = True
    for r in ins.regions:
        n = int(re.search(r'Timpani(\d)', r['file'])[1])
        r['key'] = TIMP[n]
        r['lo'], r['hi'] = {1: (0, 43), 2: (44, 47), 3: (48, 50), 4: (51, 53), 5: (54, 127)}[n]
    return ins


def meta(name, path, pattern, **kw):
    return sampler.folder('meta_' + name, f'{META}/{path}/ogg', pattern, octaves=0, **kw)


VD = f'{KARO}/virtuosity_drums/Samples'
MICS = {
    'kick': dict(kickmic=0.0, oh=-5.0, room=-7.0), 'snare': dict(snaremic=-1.0, oh=0.0, room=-6.0, mid=-8.0),
    'ltom': dict(oh=0.0, mid=-3.0, room=-6.0), 'htom': dict(oh=0.0, mid=-3.0, room=-6.0),
    'hh': dict(oh=0.0, mid=-8.0, room=-12.0), 'ride': dict(oh=0.0, mid=-8.0, room=-8.0), 'crash': dict(oh=0.0, mid=-8.0, room=-6.0),
}


def kit(piece, pattern, **kw):
    """ドラムセット。複数のマイクの録音を混ぜ、1件の録音として扱う。"""
    import numpy as np
    import soundfile as sf
    out = os.path.join(sampler.CACHE, 'kit')
    os.makedirs(out, exist_ok=True)
    files = []
    for f in sorted(os.listdir(f'{VD}/oh/{piece}')):
        m = re.fullmatch(r'oh_' + pattern + r'(?:_vl(\d+))?(?:_rr(\d+))?\.(flac|wav)', f)
        if not m:
            continue
        dst = f'{out}/{f.rsplit(".", 1)[0]}.wav'
        if not os.path.exists(dst):
            mix = None
            for mic, g in MICS[piece].items():
                p = f'{VD}/{mic}/{piece}/{mic}{f[2:]}'
                if not os.path.exists(p):
                    continue
                x, sr = sf.read(p, dtype='float32', always_2d=True)
                x = np.repeat(x, 2, 1) if x.shape[1] == 1 else x
                x = x * 10 ** (g / 20)
                if mix is None:
                    mix = x
                else:
                    n = max(len(mix), len(x))
                    mix = np.pad(mix, ((0, n - len(mix)), (0, 0))) + np.pad(x, ((0, n - len(x)), (0, 0)))
            sf.write(dst + '.tmp', mix, sr, subtype='FLOAT', format='WAV')
            os.replace(dst + '.tmp', dst)
        files.append((int(m[1] or 1), dst))
    return sampler.pieces('kit_' + re.sub(r'\W', '', pattern), files, **kw)


def perc(name, path, layers, **kw):
    """layers は、弱い順に並べた、ファイル名の正規表現の一覧とする。"""
    names = sorted(os.listdir(f'{VCSL}/{path}'))
    files = [(i, f'{VCSL}/{path}/{n}') for i, l in enumerate(layers) for n in names if re.fullmatch(l + r'\.wav', n)]
    if not files:
        raise FileNotFoundError(f'{name}: {path}')
    return sampler.pieces('perc_' + name, files, **kw)


MEM = 'Membranophones/Struck Membranophones'
MAKE.update({
    'kick': lambda: kit('kick', 'kick_snoff', release=0.5),
    'snare': lambda: kit('snare', 'snare_center', release=0.5),
    'rimshot': lambda: kit('snare', 'snare_rimshot', release=0.5),
    'stick': lambda: kit('snare', 'snare_crossstick', release=0.5),
    'flam': lambda: kit('snare', 'snare_flam', release=0.5),
    'hh': lambda: kit('hh', 'hh_closed', release=0.3),
    'hh.half': lambda: kit('hh', 'hh_half', release=0.12),
    'hh.open': lambda: kit('hh', 'hh_open', release=0.12),
    'hh.pedal': lambda: kit('hh', 'hh_pedal', release=0.3),
    'ride': lambda: kit('ride', 'ride_ride', release=2.0),
    'ride.bell': lambda: kit('ride', 'ride_bell', release=2.0),
    'crash': lambda: kit('crash', 'crash_crash', release=3.0),
    'tom.lo': lambda: kit('ltom', 'ltom_center', release=1.0),
    'tom.hi': lambda: kit('htom', 'htom_center', release=1.0),
    'bigdrum': lambda: perc('bigdrum', f'{MEM}/Bass Drum 1', [r'.*_v2_.*', r'.*_v3_.*', r'.*_v5_.*', r'.*_v7_.*'], release=2.5),
    'framedrum': lambda: perc('framedrum', f'{MEM}/Frame Drum', [r'HDrumL_Hand_.*', r'HDrumL_Hit_v2.*', r'HDrumL_Hit_v3.*'], release=1.2),
    'framedrum.hi': lambda: perc('framedrumhi', f'{MEM}/Frame Drum', [r'HDrumS_Hand_.*', r'HDrumS_Hit_v2.*', r'HDrumS_Hit_v3.*'], release=1.0),
    'taiko': lambda: perc('tomlow', f'{MEM}/Tom 2/Mallet', [r'TomL_HitM_v2.*', r'TomL_HitM_v3.*', r'TomL_HitM_v4.*'], release=1.5),
    'taiko.hi': lambda: perc('tomhigh', f'{MEM}/Tom 1/Mallet', [r'TomH_HitM_v2.*', r'TomH_HitM_v3.*', r'TomH_HitM_v4.*'], release=1.2),
    'darbuka.dum': lambda: perc('dbkdum', f'{MEM}/Darbuka', [r'Darbuka_1_hit_vl1.*', r'Darbuka_1_hit_vl2.*'], release=0.6),
    'darbuka.tek': lambda: perc('dbktek', f'{MEM}/Darbuka', [r'Darbuka_3_hit_vl1.*', r'Darbuka_3_hit_vl2.*'], release=0.5),
    'darbuka.ka': lambda: perc('dbkka', f'{MEM}/Darbuka', [r'Darbuka_5_hit_vl1.*', r'Darbuka_5_hit_vl2.*'], release=0.5),
    'bongo.hi': lambda: perc('bongohi', f'{MEM}/Bongos', [r'BongoH_Hit1_v1.*', r'BongoH_Hit1_v2.*', r'BongoH_Hit1_v3.*'], release=0.5),
    'bongo.lo': lambda: perc('bongolo', f'{MEM}/Bongos', [r'BongoL_Hit1_v1.*', r'BongoL_Hit1_v2.*', r'BongoL_Hit1_v3.*'], release=0.5),
    'ropesnare': lambda: perc('ropesnare', f'{MEM}/Snare Drum, Rope Tension/Hi', [rf'RopeSnare_hi_sn_Main_vl{i}.*' for i in (1, 2, 3, 4)], release=0.6),
    'tambourine': lambda: perc('tamb', f'{IDI}/Tambourine 1', [r'Tamb1_Hit_v1.*', r'Tamb1_Hit_v2.*'], release=0.6),
    'tambourine.shake': lambda: perc('tambshake', f'{IDI}/Tambourine 1', [r'Tamb1_Shake.*'], release=0.4),
    'shaker.down': lambda: perc('shkd', f'{IDI}/Shaker, Small', [r'Mid_ShakerHighFaster_Down.*'], release=0.3),
    'shaker.up': lambda: perc('shku', f'{IDI}/Shaker, Small', [r'Mid_ShakerHighFaster_Up.*'], release=0.3),
    'triangle': lambda: perc('tri', f'{IDI}/Triangles', [r'Triangle3_Hit_v1.*', r'Triangle3_Hit_v2.*'], release=2.0),
    'triangle.mute': lambda: perc('trim', f'{IDI}/Triangles', [r'Triangle3_HitFM_v1.*', r'Triangle3_HitFM_v2.*'], release=0.5),
    'clash': lambda: perc('clash', f'{IDI}/Clash Cymbals 1', [r'cymbal_crash1_pp.*', r'cymbal_crash1_mp.*', r'cymbal_crash1_mf.*', r'cymbal_crash1_ff.*'], release=4.0),
    'cymbal': lambda: perc('scym', f'{IDI}/Suspended Cymbal 1', [r'susCymb1_hit_pp1', r'susCymb1_hit_mp1', r'susCymb1_hit_f1', r'susCymb1_hit_fff1'], release=4.0),
    'cymbal.swell': lambda: perc('scymsw', f'{IDI}/Suspended Cymbal 1', [r'susCymb1_cresc_4s'], release=1.0),
    'cymbal.swell2': lambda: perc('scymsw2', f'{IDI}/Suspended Cymbal 1', [r'susCymb1_cresc_1.5s'], release=1.0),
    'gong': lambda: perc('gong', f'{IDI}/Gong 1', [r'gong_p', r'gong_mf', r'gong_f'], release=6.0),
    'marktree': lambda: perc('marktree', f'{IDI}/Mark Trees/Legacy', [r'windchimes_asc1', r'windchimes_slowAsc1'], release=3.0),
    'marktree.desc': lambda: perc('marktreed', f'{IDI}/Mark Trees/Legacy', [r'windchimes_desc1'], release=3.0),
    'woodblock': lambda: vsco_file('claves', 'Percussion', [r'Claves1_Hit_v1.*', r'Claves1_Hit_v2.*', r'Claves1_Hit_v3.*'], release=0.4),
    'cajon.lo': lambda: perc('cajlo', f'{IDI}/Cajon', [r'Cajon_hit1_mp.*', r'Cajon_hit1_f_.*', r'Cajon_hit1_fff.*'], release=0.6),
    'cajon.hi': lambda: perc('cajhi', f'{IDI}/Cajon', [r'Cajon_hit3_p_.*', r'Cajon_hit3_mp.*', r'Cajon_hit3_f_.*'], release=0.5),
})


def vsco_file(name, path, layers, **kw):
    names = sorted(os.listdir(f'{VSCO}/{path}'))
    files = [(i, f'{VSCO}/{path}/{n}') for i, l in enumerate(layers) for n in names if re.fullmatch(l + r'\.wav', n)]
    return sampler.pieces('perc_' + name, files, **kw)


@functools.lru_cache(None)
def get(name):
    ins = MAKE[name]()
    return ins
