# BGMの生成元

BGMは、楽譜を記述した Python のコードから、生楽器の録音を使用して書き出しています。旋律、和声、編曲は、すべて本作のために新しく作成したものです。題名画面の主題を、町、翠の回廊、樹心の聖域、最後の戦闘の曲でも、形を変えて使用しています。

## 曲の一覧

- `title` 大樹: 題名画面
- `town` 根方の町: 町と、町の施設
- `area1`〜`area5` 5つの領域の探索（翠の回廊、霧雨の水郷、朽葉の根窟、月影の祭殿、樹心の聖域）
- `battle1` 牙を研ぐ者たち: 地下1〜10階の戦闘
- `battle2` 影を裂く刃: 地下11階以降の戦闘
- `strong` 根を震わすもの: 強敵との戦闘
- `lord` 大樹の守り手: 領域の主との戦闘
- `last` 樹心: 最下層の主との戦闘
- `win` 実りの帰路: 戦闘に勝利した後の、結果の表示

曲と場面の対応は、`js/music.js` の `battleTrack` と `fieldMusic`、および `bgm('…')` を記述した箇所で決めています。

## ファイル

- `sampler.py` 音源の読み込みと発音（音の高さと強さの選択、持続音の繰り返し、余韻）
- `bank.py` 楽器の名前と、音源のファイルの対応
- `song.py` 楽譜の記法、演奏の揺らぎ、残響、音量の均衡、全体の仕上げ、繰り返す区間の作成
- `check.py` 音量、最大値、帯域、繰り返しの継ぎ目の測定と、半音の衝突など、譜面の点検
- `tracks/` 曲ごとの楽譜。`drums.py` は打楽器の型
- `render.py` 曲を WAV（24bit）として書き出す
- `pack.py` 書き出した曲を圧縮して `assets/bgm/` に置き、`js/tracks.js` を更新する

## 手順

Python 3.12 以降、ffmpeg（libopus）、約4GBの空き容量が必要です。音源は、このリポジトリには含めていません。

```sh
pip install numpy scipy numba soxr soundfile pyloudnorm
export XA_SAMPLES=~/xa-samples; mkdir -p $XA_SAMPLES && cd $XA_SAMPLES
git clone --depth 1 https://github.com/sgossner/vsco-2-ce sgossner/vsco-2-ce
git clone --depth 1 -b SFZ https://github.com/sgossner/vsco-2-ce vsco-sfz
git clone --depth 1 https://github.com/sgossner/vcsl sgossner/vcsl
git clone --depth 1 https://github.com/sfzinstruments/karoryfer-bigcat.cello sfzinstruments/karoryfer-bigcat.cello
git clone --depth 1 https://github.com/sfzinstruments/karoryfer.emilyguitar sfzinstruments/karoryfer.emilyguitar
git clone --depth 1 https://github.com/sfzinstruments/legato_vocal_tutorial sfzinstruments/legato_vocal_tutorial
git clone --depth 1 https://github.com/sfzinstruments/virtuosity_drums sfzinstruments/virtuosity_drums
git clone --depth 1 https://github.com/facebookincubator/meta-open-sound facebookincubator/meta-open-sound

cd （このリポジトリ）/tools/music
python render.py --lint         # 譜面のみを点検する
python render.py title town     # 曲を書き出す（省略時は全曲。1曲につき1〜3分）
python pack.py                  # 圧縮して、ゲームに組み込む
```

書き出した WAV は `~/xa-music-out`（`XA_MUSIC_OUT` で変更可能）に保存します。

## 曲の構造

1つのファイルは「冒頭の余白、前奏、繰り返す区間、その冒頭7.5秒分の再録」の順に並んでいます。再録の部分には、前の周の残響が重なっています。再生時は `js/tracks.js` の `from` と `to` の間を繰り返すため、残響が途切れず、継ぎ目の前後は同じ波形になります。

## 音源と利用条件

使用した音源は、次の7種です。いずれも CC0 1.0（著作権の放棄）で公開されており、商用を含む利用、改変、再配布が認められ、表記の義務もありません。ここでは、出典を明らかにする目的で記載します。

- VSCO 2: Community Edition（Versilian Studios、Sam Gossner）: 弦楽器の合奏、独奏バイオリン、木管楽器、金管楽器、パイプオルガン、打楽器の一部 https://github.com/sgossner/vsco-2-ce
- Versilian Community Sample Library（Versilian Studios）: ハープ、ピアノ、リコーダー、チェンバロ、鍵盤打楽器、鐘、打楽器など https://github.com/sgossner/vcsl
- Karoryfer x bigcat cello: 独奏チェロ https://github.com/sfzinstruments/karoryfer-bigcat.cello
- Emilyguitar（Karoryfer Samples）: 電気ギター https://github.com/sfzinstruments/karoryfer.emilyguitar
- Legato Vocal Tutorial（Karoryfer Samples）: 歌声 https://github.com/sfzinstruments/legato_vocal_tutorial
- Virtuosity Drums（Versilian Studios）: ドラム https://github.com/sfzinstruments/virtuosity_drums
- Meta Open Sound の Meta Nylon Guitar と Meta Electric Bass: ギター、ベース https://github.com/facebookincubator/meta-open-sound
