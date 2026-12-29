# 人物、敵、品物の絵の制作

立体の下描きを Blender（pip の `bpy`）で組み立て、部品の番号、地の色、面の向き、奥行きだけを取り出し、手描きのドット絵として塗り分けます（`cel.py`）。

**描き方の方針（HD-2D）**: 人物、敵、武器は、影・地・明の少ない色で面を塗り分けた、平面的なドット絵とします。質感の粒、滑らかな濃淡、映り込みは描きません。奥行き、光、ぼかしは、背景と画面側の演出が担当します。

座標の単位は基準の画素（画面の幅が320）で、**絵は1単位を2ドット**とします。

準備: `pip install bpy scikit-image scipy OpenEXR pillow numpy`（Python 3.13、約430MB）。できあがった画像はリポジトリに含めるため、公開と試験に `bpy` は不要です。

## 寸法

| 種類 | 出力先 | 枠 | 並び |
| --- | --- | --- | --- |
| 敵 | `assets/foes/＜id＞.png` | 正方形。通常 52〜64、強敵 104〜112、階層の主 160 が目安（ドット数は2倍） | 横に9枚。待機6、溜め1、攻撃1、負傷1 |
| 人物 | `assets/heroes/＜職業＞.png` | 32×32（64×64ドット）。足元の中央が (16, 28) | 列が姿勢（`hero.py` の `POSES`）、行が外見3種 |
| 町の人 | `assets/heroes/npc＜番号＞.png` | 同上 | 横に待機4枚 |
| 手に持つ武器 | `assets/weapons.png` | 32×32（64×64ドット）。握る位置が中央 | 列が斜め上・左・真上、行が武器 |
| アイコン | `assets/icons.png` | 24×24（48×48ドット） | `js/icon-map.js` の座標は、24×24 の単位のまま |

## 敵

1. `foes_＜領域＞.py` に、敵の id と同名の関数を追加します。見本は `foes_1.py` の `wolf`。`Pose` の `b`（呼吸）、`wave`（揺れ）、`wind`、`hit`、`hurt` を、体の位置へ反映します。体は +x を向けて組み立てます。
2. 確認: `python3 foe.py wolf -p 0,6,7,8 -o /tmp/p.png`（0〜5 が待機、6 が溜め、7 が攻撃、8 が負傷。1枚 1〜3秒）
3. 出力: `python3 foe.py wolf`（1体 5〜20秒）。`js/enemies.js` に登録済みの敵は、`size`、`head`（`s.mark('head', …)`）、`mouth`（技の起点。頭と異なる場合）が自動で書き換わります。未登録の場合は、表示された値を記入します。「枠からはみ出ています」と表示された場合は、`@foe` の `size`、`foot`、`cx`（左右の中心）を調整します。`@foe(…, fit=True)` とした場合は、大きめの `size` を指定しておくと、9枚の絵がちょうど収まる大きさへ、出力の際に枠を縮小します。`zoom` は、組み立てた体全体の倍率です。

見本: 獣 `wolf`、`bear`、`lion`、虫 `beetle`、`spider`、翅と翼 `moth`、`serpent`、石像 `golem`、鎧 `knight`、植物 `pitcher`、`treant`、灯り `wisp`、竜 `dragon`。毛（`fur`）、苔（`moss`）、目（`eye`）、牙と爪（`spikes`）、蔦（`vine`）、花（`blossom`）、炎（`flame`）、翅や布（`panel`）は `parts.py` に、朽葉の根窟、月影の祭殿、樹心の聖域の敵で共用する部品は `parts_b.py` に、傾き、縞、とぐろ、人に近い顔の補助は `frame.py` にあります。画面から見た向きで部品を置く場合は `scr` を使用します。光は、画面の中央の上（敵から見て右上）から当たります。

`js/enemies.js` の `boss`（強敵）と `lord`（階層の主）により、戦闘での位置と演出の大きさが変わります。

画面側は、待機の6枚を繰り返し、行動の開始で「溜め」、踏み込みと命中で「攻撃」、被弾で「負傷」に切り替えます。体の幅と高さ、足元の余白は、画像から自動で求めます。

## 人物

1. `heroes_＜名称＞.py` に、職業の id と同名の関数を追加します。見本は `heroes_1.py`。骨格、目と口、共通の衣服は `Body`（`face`、`torso`、`arms`、`legs`、`skirt`、`cape`、`hair`、`eyes`）を使用し、外見3種は `@hero([...])` に渡します（髪型も変えると見分けやすくなります）。
2. 確認: `python3 hero.py swordsman -p idle0,strike -l 0,1,2 -o /tmp/p.png`
3. 出力: `python3 hero.py swordsman`（1職業 40秒ほど）。手の位置は `js/hero-map.js` に追記されます。職業を並行して描画できます。
4. `js/data.js` の `JOBS` に、武器の持ち方 `grip` を指定できます。`main`（既定。右手、体の後ろ）、`off`（左手、体の手前。弓）、`both`（両手に1本ずつ。双剣）。動きの側では、`u.pose` に姿勢の名前、`u.wa` と `u.wa2` に右手と左手の武器の角度、`S.hand(u, 長さ, 0か1)` で手の位置を使用します。

姿勢を追加した場合は、全職業の描き直しが必要です。

## 品物（装備、アイテム、素材）

`items_＜名称＞.py` に、形（`@shape`）と、「形 × 素材 × 寸法」の組み合わせ（`item(...)`）を登録します。見本は `items_1.py` の剣と帽子。武器は `items_weapons.py`、胴と頭は `items_armor.py`、腕と足は `items_limbs.py`、装飾品は `items_charms.py`、消耗品は `items_goods.py`、素材は `items_basic.py`、`items_materials.py`。共通の部品（刃、三日月、葉、紅葉、炎、雫、翼、角、刻印、鱗など）は `gear_parts.py` にあります。

1. 確認: `python3 item.py sword1 cap1 -o /tmp/p.png`
2. 出力: `python3 item.py`（全て）、`python3 item.py -n`（未出力の品物だけ）。`tools/art/icons3d/` と `tools/art/held3d/` に保存されます。1点 0.5秒ほど。
3. 反映: `tools/art` で `python3 icons.py` と `python3 weapons.py` を実行します（`bpy` は不要、各15秒ほど）。

立体の絵がない品物は、従来の `icons.py`、`gear_icons.py`、`held.py` の図形を2倍の細かさで描画します。

`assets/icons.png`、`assets/weapons.png`、`js/icon-map.js`、`js/weapon-map.js`、`js/hero-map.js` が競合した場合は、dev の内容を取り込んだ後に、上記のスクリプトを再実行してください。

## 部品

- `clay.py`: 球（`ball`）、棒（`rod`、`limb`）、箱（`box`）、輪（`ring`）を滑らかにつなぐ体。`group` を分けると、つながらずに重なります。`mat` は材質。
- `cel.py`: 材質ごとの塗り方（`STYLE`、`KIND`）、光の向き、輪郭線。人物、敵、品物の全てが使用します。
- `dot.py`: 材質の名称（`MATS`）と、毛（`tufts`）、葉と羽根（`cards`、`clump`）、結晶（`gem`）、管（`tube`）、板（`slab`）、回転体（`lathe`）、灯り（`lamp`）、共通の色への集約（`palette`）。
- 色は地の色だけを指定します。影と明の色、輪郭線は、塗り分けの際に加わります。細かな部品を増やすより、1つの部品を4ドット以上の大きさにすると、手描きに近い見え方になります。
