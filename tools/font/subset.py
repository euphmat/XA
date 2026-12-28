# 画面の書体（Zen Antique Soft）を、必要な文字だけに絞って assets/font/ に出力する。
# 準備: pip install fonttools brotli、npm pack @fontsource/zen-antique-soft を展開し、その files フォルダーを引数に渡す
#   python3 subset.py <files フォルダー>
import glob, os, re, sys
from fontTools import subset
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.join(here, '..', '..'); src = sys.argv[1]
text = ''.join(open(f, encoding='utf-8').read() for f in glob.glob(f'{root}/js/*.js') + [f'{root}/index.html'])
jis1 = ''.join(bytes([0xA0 + k, 0xA0 + t]).decode('euc_jp', 'ignore') for k in list(range(1, 9)) + list(range(16, 48)) for t in range(1, 95))  # 記号、仮名、第一水準の漢字
used = {c for c in text + jis1 if ord(c) > 0x7f}
def cut(name, chars, out):
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'palt', 'liga']; o.drop_tables += ['vhea', 'vmtx']; f = subset.load_font(f'{src}/{name}', o); s = subset.Subsetter(o); s.populate(text=chars); s.subset(f); have = set(f.getBestCmap()); subset.save_font(f, f'{root}/assets/font/{out}', o); return have
lat = cut('zen-antique-soft-latin-400-normal.woff2', ''.join(map(chr, range(0x20, 0x7f))) + '×÷±·', 'ZenAntiqueSoft-latin.woff2')
jp = cut('zen-antique-soft-japanese-400-normal.woff2', ''.join(sorted(used)), 'ZenAntiqueSoft.woff2')
# 第一水準以外の文字の一覧。tests/font.test.js が、収録漏れの検出に使用する
open(f'{here}/extra.txt', 'w', encoding='utf-8').write(''.join(sorted(c for c in used - set(jis1) if ord(c) in jp)) + '\n')
print('収録なし:', ''.join(sorted(c for c in used if c in text and ord(c) not in jp | lat)))
