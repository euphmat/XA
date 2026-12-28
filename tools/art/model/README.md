# 人物、敵、品物の絵の制作

立体を組み立てて Blender（pip の `bpy`）で描画し、町の絵と同じ細かさのドット絵へ変換します。座標の単位は基準の画素（画面の幅が320）で、**絵は1単位を2ドット**とします。

準備: `pip install bpy scikit-image scipy OpenEXR pillow numpy`（Python 3.13、約430MB）。できあがった画像はリポジトリに含めるため、公開と試験に `bpy` は不要です。

## 寸法

| 種類 | 出力先 | 枠 | 並び |
| --- | --- | --- | --- |
| 敵 | `assets/foes/＜id＞.png` | 正方形。通常 48、強敵 80、ボス 128（ドット数は2倍） | 横に9枚。待機6、溜め1、攻撃1、負傷1 |
| 人物 | `assets/heroes/＜職業＞.png` | 32×32（64×64ドット）。足元の中央が (16, 28) | 列が姿勢（`hero.py` の `POSES`）、行が外見3種 |
| 町の人 | `assets/heroes/npc＜番号＞.png` | 同上 | 横に待機4枚 |
| 手に持つ武器 | `assets/weapons.png` | 32×32（64×64ドット）。握る位置が中央 | 列が斜め上・左・真上、行が武器 |
| アイコン | `assets/icons.png` | 24×24（48×48ドット） | `js/icon-map.js` の座標は、24×24 の単位のまま |

## 敵

1. `foes_＜領域＞.py` に、敵の id と同名の関数を追加します。見本は `foes_1.py` の `wolf`。`Pose` の `b`（呼吸）、`wave`（揺れ）、`wind`、`hit`、`hurt` を、体の位置へ反映します。体は +x を向けて組み立てます。
2. 確認: `python3 foe.py wolf -p 0,6,7,8 -o /tmp/p.png`（0〜5 が待機、6 が溜め、7 が攻撃、8 が負傷。1枚 1〜3秒）
3. 出力: `python3 foe.py wolf`（1体 10〜40秒）。表示された `size` と `head` を `js/enemies.js` に記入します。技の起点が頭と異なる場合は `mouth: [x, y]` を加えます。

画面側は、待機の6枚を繰り返し、行動の開始で「溜め」、踏み込みと命中で「攻撃」、被弾で「負傷」に切り替えます。体の幅と高さ、足元の余白は、画像から自動で求めます。

## 人物

1. `heroes_＜名称＞.py` に、職業の id と同名の関数を追加します。見本は `heroes_1.py`。骨格、目と口、共通の衣服は `Body`（`face`、`torso`、`arms`、`legs`、`skirt`、`cape`、`hair`、`eyes`）を使用し、外見3種は `@hero([...])` に渡します（髪型も変えると見分けやすくなります）。
2. 確認: `python3 hero.py swordsman -p idle0,strike -l 0,1,2 -o /tmp/p.png`
3. 出力: `python3 hero.py swordsman`（1職業 1〜3分）。手の位置は `js/hero-map.js` に追記されます。職業を並行して描画できます。
4. `js/data.js` の `JOBS` に、武器の持ち方 `grip` を指定できます。`main`（既定。右手、体の後ろ）、`off`（左手、体の手前。弓）、`both`（両手に1本ずつ。双剣）。動きの側では、`u.pose` に姿勢の名前、`u.wa` と `u.wa2` に右手と左手の武器の角度、`S.hand(u, 長さ, 0か1)` で手の位置を使用します。

姿勢を追加した場合は、全職業の描き直しが必要です。

## 品物（装備、アイテム、素材）

`items_＜名称＞.py` に、形（`@shape`）と、「形 × 素材 × 寸法」の組み合わせ（`item(...)`）を登録します。見本は `items_1.py` の剣と帽子。

1. 確認: `python3 item.py sword1 cap1 -o /tmp/p.png`
2. 出力: `python3 item.py`（全て）、`python3 item.py -n`（未出力の品物だけ）。`tools/art/icons3d/` と `tools/art/held3d/` に保存されます。1点 1〜4秒。
3. 反映: `tools/art` で `python3 icons.py` と `python3 weapons.py` を実行します（`bpy` は不要、各15秒ほど）。

立体の絵がない品物は、従来の `icons.py`、`gear_icons.py`、`held.py` の図形を2倍の細かさで描画します。

`assets/icons.png`、`assets/weapons.png`、`js/icon-map.js`、`js/weapon-map.js`、`js/hero-map.js` が競合した場合は、dev の内容を取り込んだ後に、上記のスクリプトを再実行してください。

## 部品

- `clay.py`: 球（`ball`）、棒（`rod`、`limb`）、箱（`box`）、輪（`ring`）を滑らかにつなぐ体。`group` を分けると、つながらずに重なります。`mat` は材質。
- `dot.py`: 材質（`MATS`）と、毛（`tufts`）、葉と羽根（`cards`、`clump`）、結晶（`gem`）、管（`tube`）、板（`slab`）、回転体（`lathe`）、灯り（`lamp`）、描画（`shoot`）、ドット絵への変換（`dots`、`palette`）。
- 色は「暗い部分をやや寒色、明るい部分をやや暖色」とし、地の色は鮮やかさを抑えずに指定します。輪郭線と陰影は変換時に加わるため、色の指定は不要です。
