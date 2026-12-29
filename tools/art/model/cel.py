# 立体の下描きから、手描きのドット絵を作成する。面ごとに 影・地・明 の少ない色で塗り分け、質感の粒、滑らかな濃淡、映り込みは描かない
# 描画（Blender）で取り出すのは、部品の番号、地の色、面の向き、奥行きだけで、陰影と輪郭線はすべてドット単位で決める
import math, os, tempfile
import numpy as np
import bpy
import OpenEXR
from kit3 import *
import clay
import dot
from dot import SS, quiet, palette, strip, save

# 材質ごとの塗り方。tones は (しきい値, 明るさ, 色の寄せ先, 寄せる強さ) を、暗い順に並べる。しきい値は光の当たり方（0〜1）
COOL, WARM = '#2a2350', '#fff2c8'
def ramp(*t): return t
clay.HARD = True
STYLE = dict(
    base=ramp((-1, .56, COOL, .24), (.37, .98, None, 0), (.83, 1.14, WARM, .22)), # 影、地、明の3色
    soft=ramp((-1, .70, COOL, .14), (.30, 1., None, 0)), # 2色
    face=ramp((-1, .80, '#a03c50', .20), (.24, 1., None, 0)),
    hair=ramp((-1, .50, COOL, .26), (.40, .90, None, 0), (.74, 1.14, WARM, .16), (.94, 1.28, WARM, .46)),
    metal=ramp((-1, .42, COOL, .30), (.34, .70, COOL, .10), (.60, 1.0, None, 0), (.86, 1.2, '#ffffff', .40), (.955, 1.3, '#ffffff', .85)),
    gold=ramp((-1, .50, '#5a1c30', .30), (.34, .94, None, 0), (.70, 1.2, '#fff6b0', .50)),
    glow=ramp((-1, 1., None, 0)),
    dark=ramp((-1, 1., None, 0)),
)
KIND = dict(face='face', skin='base', hair='hair', steel='metal', metal='metal', gold='gold', gem='hair', glow='glow', lamp='glow', eye='glow', fire='glow', water='soft', glass='hair', dark='dark', shell='hair', horn='base', bone='base', slime='hair')
L_ = unit(np.array([-.50, .66, .56])) # 画面の左上、手前からの光（x は右、y は上、z は手前）

def _flat(name):
    """地の色だけを出力する材質"""
    m = bpy.data.materials.new(name); m.use_nodes = True; N, K = m.node_tree.nodes, m.node_tree.links; [N.remove(n) for n in list(N) if n.type != 'OUTPUT_MATERIAL']; o = N[0]; c = N.new('ShaderNodeVertexColor'); c.layer_name = 'Col'; e = N.new('ShaderNodeEmission'); K.new(c.outputs[0], e.inputs[0]); K.new(e.outputs[0], o.inputs[0]); m.pass_index = list(dot.MATS).index(name); return m
class Stage(dot.Stage):
    """dot.py の Stage と同じ部品を使用し、塗り分けに必要な素材だけを描画する"""
    def __init__(s, light=None, memo=None): super().__init__(light, memo); s.real, dot.material = dot.material, s.mat; s.flat = {}
    def mat(s, name):
        if name not in s.flat: s.flat[name] = _flat(name)
        return s.flat[name]
    def shoot(s, w, h=None, foot=2., tilt=11, spp=1, cx=0., samples=None):
        h = h or w; objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']; sc = bpy.context.scene; r = sc.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y, r.resolution_percentage = w * 2 * SS, h * 2 * SS, 100; c = sc.cycles; c.samples = 1; c.use_denoising = False; c.max_bounces = 0; c.use_adaptive_sampling = False; c.pixel_filter_type = 'BOX'; r.film_transparent = True; r.filter_size = .02; sc.view_settings.view_transform = 'Raw'
        for i, o in enumerate(objs): o.pass_index = i + 1
        a = math.radians(tilt); d = bpy.data.cameras.new('c'); d.type = 'ORTHO'; d.ortho_scale = max(w, h); d.clip_end = 2000; o = bpy.data.objects.new('c', d); sc.collection.objects.link(o); sc.camera = o; o.rotation_euler = (math.pi / 2 - a, 0, 0); s.view = (np.array([1., 0, 0]), np.array([0, math.sin(a), math.cos(a)]), np.array([0, math.cos(a), -math.sin(a)])); ctr = np.array([cx, 0, 0]) + s.view[1] * (h / 2 - foot); s.eye = ctr - s.view[2] * 500; o.location = tuple(s.eye)
        v = sc.view_layers[0]; v.use_pass_z = v.use_pass_normal = v.use_pass_object_index = v.use_pass_material_index = True; i = r.image_settings; i.media_type = 'MULTI_LAYER_IMAGE'; i.file_format = 'OPEN_EXR_MULTILAYER'; i.color_depth = '32'; f = tempfile.mktemp('.exr'); r.filepath = f
        with quiet(): bpy.ops.render.render(write_still=True)
        P = {q.name().split('.')[-1]: (lambda c: c[0] if len(c) == 1 else np.stack(c, -1))([q.channels[k].pixels.astype(np.float32) for k in sorted(q.channels)]) for q in OpenEXR.File(f).parts}; os.remove(f); dot.material = s.real
        t = math.radians(s.turn); T = np.array([[math.cos(t), -math.sin(t), 0], [math.sin(t), math.cos(t), 0], [0, 0, 1]]); pts = {k: (round(float(w / 2 + (T @ p - ctr) @ s.view[0]), 2), round(float(h / 2 - (T @ p - ctr) @ s.view[1]), 2)) for k, p in s.marks.items()}
        n = P['Normal'] @ np.stack([s.view[0], s.view[1], -s.view[2]]).T; g = lambda k: np.round(next(v for q, v in P.items() if q.replace(' ', '').lower() == k)).astype(int).reshape(P['Depth'].shape[:2])
        return dict(c=P['Combined'], z=P['Depth'].reshape(P['Depth'].shape[:2]), n=n, obj=g('objectindex'), mat=g('materialindex'), marks=pts)

def _near(a, fill): p = np.pad(a, [(1, 1), (1, 1)] + [(0, 0)] * (a.ndim - 2), constant_values=fill); return [p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]]
def light(o, flat=.35, reach=5., drop=.42):
    """光の当たり方（0〜1）。flat は面の丸みを抑える強さ、reach は手前の部品が落とす影の長さ（基準画素）"""
    n = o['n'].copy(); n[..., 2] += flat; n = n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-6); l = np.clip(n @ L_ * .62 + .38, 0, 1); z = o['z']; a = o['c'][..., 3] > .5; z = np.where(a, z, 1e6); k = 2 * SS; sh = np.zeros(z.shape, bool)
    for d in np.linspace(.6, reach, 8): # 光の向きにある、手前の部品を探す
        dx, dy = L_[0] / L_[2] * d * k, -L_[1] / L_[2] * d * k; q = np.roll(z, (-int(round(dy)), -int(round(dx))), (0, 1)); sh |= (q < z - d + .25) & (q > z - d - 3.2) & (np.roll(o['obj'], (-int(round(dy)), -int(round(dx))), (0, 1)) != o['obj'])
    return l - drop * sh
def paint(o, line=1.6, ink='#1a1020', shade=1., outline=True):
    """ドット絵に変換する。戻り値は (色, 不透明か)"""
    H, W = o['z'].shape[0] // SS, o['z'].shape[1] // SS; B = lambda a: a.reshape(H, SS, W, SS, -1).transpose(0, 2, 1, 3, 4).reshape(H, W, SS * SS, -1); a = B(o['c'][..., 3:])[..., 0] > .5; m = a.mean(-1) >= .5; key = B(o['obj'] * 64 + o['mat'])[..., 0]; key = np.where(a, key, -1); lum = B(light(o))[..., 0]; col = srgb(B(o['c'][..., :3])); zz = np.where(a, B(o['z'])[..., 0], 1e6)
    # 1ドットの中で最も広い部品を採用する
    cnt = (key[..., None, :] == key[..., :, None]).sum(-1) * (key >= 0); k = np.take_along_axis(key, cnt.argmax(-1)[..., None], -1); q = key == k; w = q / np.maximum(q.sum(-1, keepdims=True), 1); K = np.where(m, k[..., 0], -1); l = (lum * w).sum(-1); C = (col * w[..., None]).sum(2); Z = np.where(m, (np.where(q, zz, 0) * w).sum(-1), 1e6); mt = np.where(m, K % 64, -1); names = list(dot.MATS)
    out = np.zeros((H, W, 3)); tone = np.full((H, W), -1)
    for i in np.unique(mt[mt >= 0]):
        R = STYLE[KIND.get(names[i], 'base')]; p = mt == i; tone[p] = np.searchsorted([r[0] for r in R], l[p], side='right') - 1
    for _ in range(2): # 孤立した1ドットの濃淡を、周囲に揃える
        n = np.stack(_near(tone, -9)); same = np.stack(_near(K, -9)) == K; lone = (same.sum(0) >= 2) & ~((n == tone) & same).any(0); fix = np.where(same, n, 99).min(0); tone = np.where(lone & m & (fix < 90), fix, tone)
    behind = np.zeros((H, W), bool) # 手前の部品に接する、奥の部品の縁
    for q, z in zip(_near(K, -9), _near(Z, 1e6)): behind |= (q >= 0) & (q != K) & (z < Z - line)
    for i in np.unique(mt[mt >= 0]):
        R = STYLE[KIND.get(names[i], 'base')]
        for t, (_, v, to, f) in enumerate(R): p = (mt == i) & (tone == t); g = np.clip((C[p].max(-1, keepdims=True) - .62) / .38, 0, 1) if v < .75 else 0; c = np.clip(C[p] * (v + .24 * g), 0, 1); f = f * (1 - .35 * g); out[p] = c if to is None else c * (1 - f) + np.array(rgb(to)) * f
    e = behind & m; c = out[e]; out[e] = c * .40 + np.array(rgb(COOL)) * .16
    if outline:
        n = np.where(np.stack(_near(m, False))[..., None], np.stack(_near(out, 9)), 9); i = n.sum(-1).argmin(0); c0 = np.take_along_axis(n, i[None, ..., None], 0)[0]; r = ~m & (n.sum(-1).min(0) < 9); out[r] = np.clip(c0[r], 0, 1) * .26 + np.array(rgb(ink)) * .74; m = m | r
    return np.clip(out, 0, 1), m, Z
