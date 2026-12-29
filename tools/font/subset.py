# 画面の書体（マルミーニャM）を、必要な文字だけに絞って assets/font/ に出力する。
# 準備: pip install fonttools brotli。書体の原本（x12y12pxMaruMinyaM.ttf）は https://hicchicc.github.io/00ff/ で配布されている
#   python3 subset.py <x12y12pxMaruMinyaM.ttf>
import glob, os, sys
from fontTools import subset
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.join(here, '..', '..')
text = ''.join(open(f, encoding='utf-8').read() for f in glob.glob(f'{root}/js/*.js') + [f'{root}/index.html'])
jis1 = ''.join(bytes([0xA0 + k, 0xA0 + t]).decode('euc_jp', 'ignore') for k in list(range(1, 9)) + list(range(16, 48)) for t in range(1, 95))  # 記号、仮名、第一水準の漢字
used = {c for c in text + jis1 + ''.join(map(chr, range(0x20, 0x7f))) + '×÷±·' if ord(c) >= 0x20}
o = subset.Options(); o.flavor = 'woff2'; o.layout_features = []; o.hinting = False; o.drop_tables += ['vhea', 'vmtx']
f = subset.load_font(sys.argv[1], o); have = set(f.getBestCmap()); s = subset.Subsetter(o); s.populate(text=''.join(sorted(used))); s.subset(f); subset.save_font(f, f'{root}/assets/font/MaruMinyaM.woff2', o)
# 第一水準以外の文字の一覧。tests/font.test.js が、収録漏れの検出に使用する
open(f'{here}/extra.txt', 'w', encoding='utf-8').write(''.join(sorted(c for c in used - set(jis1) if ord(c) > 0x7f and ord(c) in have)) + '\n')
print('収録なし:', ''.join(sorted(c for c in used if c in text and ord(c) not in have)))
