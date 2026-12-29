# 立体を描画し、町の絵と同じ細かさ（基準画素1つにつき2ドット）のドット絵に変換する。Blender（pip の bpy）で動作する
import math, os, sys, tempfile
import numpy as np
import bpy
from mathutils import Vector
from PIL import Image
from scipy.cluster.vq import kmeans2
from scipy.spatial import cKDTree
import OpenEXR
from kit3 import *

SS = 4 # 1ドットを何分割して計算するか
# ---- 材質。色は頂点ごとに指定し、材質は光り方だけを決める ----
# rough=粗さ, metal=金属, spec=反射, emit=発光, coat=表面の艶, thru=光の透過（葉、翼膜、布）, grain=(細かさ, 濃淡の幅), bump=凹凸, glass=透明さ
MATS = dict(
    skin=dict(rough=.5, spec=.4, grain=(.55, .22), bump=.25), face=dict(rough=.55, spec=.25, emit=.16), fur=dict(rough=.85, spec=.15, thru=.3), hair=dict(rough=.42, spec=.5, grain=(.6, .12)), scale=dict(rough=.38, spec=.6, grain=(1.1, .4), bump=.7), slime=dict(rough=.12, spec=.7, coat=.8, thru=.25), shell=dict(rough=.22, spec=.6, coat=1., grain=(.3, .15)),
    stone=dict(rough=.9, spec=.2, grain=(.5, .55), bump=.8), bark=dict(rough=.9, spec=.15, grain=(.7, .6), bump=1.), wood=dict(rough=.7, spec=.3, grain=(.8, .35), bump=.4), bone=dict(rough=.45, spec=.4, grain=(.5, .2), bump=.2), horn=dict(rough=.35, spec=.5, grain=(.9, .25), bump=.3),
    metal=dict(rough=.3, metal=.9, grain=(.4, .2)), steel=dict(rough=.34, metal=.65, spec=.6, grain=(.3, .18)), gold=dict(rough=.26, metal=.9), cloth=dict(rough=.9, spec=.1, grain=(1.2, .14)), silk=dict(rough=.45, spec=.4, thru=.15), leather=dict(rough=.6, spec=.3, grain=(.9, .3), bump=.3),
    leaf=dict(rough=.5, spec=.35, thru=.35), wing=dict(rough=.4, spec=.5, thru=.55), gem=dict(rough=.06, spec=.9, coat=1., emit=.35), glow=dict(emit=1.6), lamp=dict(emit=3.2), eye=dict(emit=1.0, rough=.1, coat=1.), dark=dict(rough=1, spec=0), glass=dict(rough=.04, spec=.8, coat=1., glass=.55), fire=dict(emit=2.2), water=dict(rough=.05, spec=.8, coat=1., emit=.25, glass=.25),
)
_made = {}
def material(name):
    if name in _made: return _made[name]
    o = MATS[name]; m = bpy.data.materials.new(name); m.use_nodes = True; N, K = m.node_tree.nodes, m.node_tree.links; b = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); c = N.new('ShaderNodeVertexColor'); c.layer_name = 'Col'; src = c.outputs['Color']
    if 'grain' in o:
        g = N.new('ShaderNodeNewGeometry'); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = o['grain'][0]; n.inputs['Detail'].default_value = 4; K.new(g.outputs['Position'], n.inputs['Vector']); fac = n.outputs[0]
        r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value, r.inputs[2].default_value = .25, .75; r.inputs[3].default_value, r.inputs[4].default_value = 1 - o['grain'][1], 1 + o['grain'][1]; K.new(fac, r.inputs[0]); v = N.new('ShaderNodeVectorMath'); v.operation = 'SCALE'; K.new(src, v.inputs[0]); K.new(r.outputs[0], v.inputs['Scale']); src = v.outputs[0]
        if o.get('bump'): u = N.new('ShaderNodeBump'); u.inputs['Strength'].default_value = o['bump']; u.inputs['Distance'].default_value = .6; K.new(fac, u.inputs['Height']); K.new(u.outputs[0], b.inputs['Normal'])
    e = o.get('emit', 0)
    if e < .9: K.new(src, b.inputs['Base Color'])
    else: b.inputs['Base Color'].default_value = (.01, .01, .01, 1)
    if e: K.new(src, b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = e
    b.inputs['Roughness'].default_value = o.get('rough', .5); b.inputs['Metallic'].default_value = o.get('metal', 0); b.inputs['Specular IOR Level'].default_value = o.get('spec', .5); b.inputs['Coat Weight'].default_value = o.get('coat', 0) * .6; b.inputs['Coat Roughness'].default_value = .12
    out = next(n for n in N if n.type == 'OUTPUT_MATERIAL'); top = b.outputs[0]
    for k, kind in (('thru', 'ShaderNodeBsdfTranslucent'), ('glass', 'ShaderNodeBsdfTransparent')):
        if o.get(k): t = N.new(kind); (K.new(src, t.inputs[0]) if k == 'thru' else None); x = N.new('ShaderNodeMixShader'); x.inputs[0].default_value = o[k]; K.new(top, x.inputs[1]); K.new(t.outputs[0], x.inputs[2]); top = x.outputs[0]
    K.new(top, out.inputs[0]); _made[name] = m; return m

class Stage:
    """1枚分の舞台。部品を加え、shoot で描画する"""
    LIGHT = dict(key=(3.6, '#fff0d8', (.62, .60, -.62)), fill=(.7, '#9fb4ff', (-.8, .5, -.1)), rim=(3.4, '#cfe4ff', (-.55, -.62, -.42)), rim2=(1.6, '#ffe2b8', (.75, -.55, -.35)), sky=('#a8b8d8', '#4a4058', .62))
    def __init__(s, light=None, memo=None):
        global _made; s.memo = {} if memo is None else memo; s.picks = 0; bpy.ops.wm.read_factory_settings(use_empty=True); _made = {}; s.light = {**s.LIGHT, **(light or {})}; s.lamps = []; s.R = np.random.RandomState(5); s.turn = 0; s.marks = {}
    # ---- 部品の追加 ----
    def add(s, V, F, C, mat='skin', N=None, smooth=True, hide=False):
        """V: 頂点, F: 面（3角または4角の配列。複数の場合はリスト）, C: 頂点ごと、または1色, mat: 材質名、または (名前の並び, 面ごとの番号)"""
        V = np.asarray(V, float); Fs = F if isinstance(F, list) else [F]; C = np.broadcast_to(np.array(rgb(C) if isinstance(C, str) else C, float), (len(V), 3)); names, ix = mat if isinstance(mat, tuple) else ([mat], None)
        me = bpy.data.meshes.new('m'); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.astype(np.float32).ravel()); loops = np.concatenate([np.asarray(f).ravel() for f in Fs]); tot = np.concatenate([np.full(len(f), np.shape(f)[1]) for f in Fs]); st = np.concatenate([[0], np.cumsum(tot)[:-1]])
        me.loops.add(len(loops)); me.loops.foreach_set('vertex_index', loops.astype(np.int32)); me.polygons.add(len(tot)); me.polygons.foreach_set('loop_start', st.astype(np.int32)); me.polygons.foreach_set('use_smooth', np.full(len(tot), smooth))
        for n in names: me.materials.append(material(n))
        if ix is not None: me.polygons.foreach_set('material_index', np.asarray(ix)[np.asarray(Fs[0])[:, 0]].astype(np.int32))
        a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([lin(C), np.ones((len(V), 1))], 1).astype(np.float32).ravel()); me.update(calc_edges=True)
        if N is not None: me.normals_split_custom_set_from_vertices(unit(N).tolist())
        o = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(o); o.rotation_euler = (0, 0, math.radians(s.turn)); return o
    def clay(s, c, bump=None, tint=None):
        """粘土の体を加え、表面（Skin）を返す"""
        k = c.mesh(bump, tint); k.stage = s
        for v, f, n, col, names, ix in k.parts: s.add(v, f, col, (names, ix), N=n)
        return k
    def tufts(s, P, N, flow, L, w, C, mat='fur', lift=.45, bend=.5, tip=1.25, root=.72, jit=.25, shadow=False):
        """毛、羽根、棘。P から flow の向きへ、表面に沿って生やす。flow は1つの向き、または各点の向き。lift は起き上がりの強さ"""
        n = len(P); R = s.R
        if not n: return
        N = unit(N); D = np.broadcast_to(np.asarray(flow, float), (n, 3)); D = unit(D - N * (D * N).sum(1, keepdims=True)) + N * lift + R.randn(n, 3) * jit; D = unit(D); S = unit(np.cross(D, N) + 1e-6); L = np.broadcast_to(L, n) * R.uniform(.7, 1.3, n); w = np.broadcast_to(w, n) * R.uniform(.8, 1.2, n); down = unit(np.broadcast_to(np.asarray(flow, float), (n, 3)) + 1e-6)
        V, col = [], []; C = np.broadcast_to(np.array(rgb(C) if isinstance(C, str) else C, float), (n, 3)) * _vary(R, n, .12); hard = _hard()
        if hard: root = tip = 1
        for k, (t, q) in enumerate(((-.12, 1), (.45, .85), (1., 0))):
            c = P + D * (L * t)[:, None] + down * (L * bend * t * t)[:, None]
            if q: 
                for a in (0, 1, 2): x = 2 * math.pi * a / 3; V.append(c + S * (w * q * math.cos(x))[:, None] + N * (w * q * .6 * math.sin(x))[:, None]); col.append(C * (root + (tip - root) * max(t, 0)))
            else: V.append(c); col.append(C * tip)
        i = np.arange(n); V = np.concatenate(V); F4 = np.concatenate([np.stack([i + ((a + 1) % 3) * n, i + a * n, i + (3 + a) * n, i + (3 + (a + 1) % 3) * n], 1) for a in range(3)]); F3 = np.concatenate([np.stack([i + (3 + (a + 1) % 3) * n, i + (3 + a) * n, i + 6 * n], 1) for a in range(3)])
        NN = np.concatenate([N * .8 + D * .15 + (V[k * n:(k + 1) * n] - P) * .06 for k in range(7)]); s.add(V, [F4, F3], np.clip(np.concatenate(col), 0, 1), mat, N=NN).visible_shadow = shadow
    def cards(s, P, N, U, L, w, C, mat='leaf', fold=.18, tip=1.1, shape='leaf', droop=.0, shadow=False):
        """葉、花びら、羽根、鱗の板。U は伸びる向き、N は表の向き。shape は leaf / scale / feather"""
        n = len(P); R = s.R
        if not n: return
        U = unit(np.broadcast_to(np.asarray(U, float), (n, 3))); N = unit(N); S = unit(np.cross(U, N) + 1e-6); N = unit(np.cross(S, U)); L = np.broadcast_to(L, n); w = np.broadcast_to(w, n); K = dict(leaf=((0, .12), (.3, .9), (.65, .75), (1, .02)), scale=((0, .8), (.45, 1), (.8, .75), (1, .15)), feather=((0, .5), (.4, 1), (.82, .8), (1, .1)))[shape]
        C = np.broadcast_to(np.array(rgb(C) if isinstance(C, str) else C, float), (n, 3)) * _vary(R, n, .14); V, col, nn = [], [], []; hard = _hard()
        for t, q in K:
            c = P + U * (L * t)[:, None] - np.array([0, 0, 1.]) * (L * droop * t * t)[:, None]
            for a in (-1, 0, 1): V.append(c + S * (w * q * a)[:, None] + N * (w * q * (fold if a else 0))[:, None]); col.append(C if hard else C * (.78 + (tip - .78) * t) * (.92 if a == 0 else 1)); nn.append(N + S * a * .35)
        i = np.arange(n); F = np.concatenate([np.stack([i + (r * 3 + a) * n, i + (r * 3 + a + 1) * n, i + (r * 3 + a + 4) * n, i + (r * 3 + a + 3) * n], 1) for r in range(3) for a in (0, 1)]); s.add(np.concatenate(V), F, np.clip(np.concatenate(col), 0, 1), mat, N=np.concatenate(nn)).visible_shadow = shadow
    def clump(s, c, rad, n, size, cols, mat='leaf', shell=.5, droop=.3):
        """葉の茂み。cols は暗い色から明るい色の順"""
        R = s.R; rad = np.array(rad if np.ndim(rad) else (rad,) * 3, float); d = unit(R.randn(n, 3)); q = (shell + (1 - shell) * R.rand(n)) ** .7; P = np.asarray(c, float) + d * rad * q[:, None]; N = unit(d / rad); e = np.clip((N[:, 2] * .5 + .5) * .75 + (q - .75) * .9 + R.uniform(-.15, .2, n), 0, .999); pal = np.array([rgb(k) for k in cols]); s.cards(P, N + R.randn(n, 3) * .35, N * .5 + R.randn(n, 3) * .8, size * R.uniform(.7, 1.35, n), size * .42 * R.uniform(.8, 1.2, n), pal[(e * len(pal)).astype(int)], mat, droop=droop)
    def gem(s, c, r, h, col, up=(0, 0, 1), n=6, mat='gem', base=.35):
        """両端の尖った結晶。r は太さ、h は高さ"""
        M = rot_to((0, 0, 1), up); a = np.linspace(0, 2 * math.pi, n, endpoint=False); V = np.concatenate([[(0, 0, 0)], np.stack([np.cos(a) * r * .8, np.sin(a) * r * .8, 0 * a + h * base * .4], 1), np.stack([np.cos(a) * r, np.sin(a) * r, 0 * a + h * .68], 1), [(0, 0, h)]]) @ M.T + np.asarray(c, float); i = np.arange(n); j = (i + 1) % n; T = np.array(rgb(col)); W, F3, Cc = [], [], []
        for tri, q in [((0 * i, 1 + j, 1 + i), .7), ((1 + i, 1 + j, 1 + n + j), .92), ((1 + i, 1 + n + j, 1 + n + i), .92), ((1 + n + i, 1 + n + j, 0 * i + 1 + 2 * n), 1.2)]:
            for k in range(n): W += [V[tri[0][k]], V[tri[1][k]], V[tri[2][k]]]; Cc += [np.clip(T * q * (.82 + .36 * ((k * 7) % 5) / 4), 0, 1)] * 3
        s.add(np.array(W), np.arange(len(W)).reshape(-1, 3), np.array(Cc), mat, smooth=False)
    def tube(s, pts, rad, col, mat='skin', n=10, sub=5, shadow=True):
        """曲線に沿った管。col は1色、または根元から先端への色の並び"""
        from clay import curve, mixc
        Q, R_ = curve(pts, rad, sub); T = unit(np.gradient(Q, axis=0)); u = unit(np.cross(T[0], (0, 0, 1) if abs(T[0][2]) < .9 else (0, 1, 0))); V, C, N = [], [], []; A = np.linspace(0, 2 * math.pi, n, endpoint=False)
        for k, (q, t) in enumerate(zip(Q, T)):
            u = unit(u - t * (u @ t)); v = np.cross(t, u); c = np.array(rgb(mixc(col, k / (len(Q) - 1)) if isinstance(col, list) else col))
            for a in A: d = u * math.cos(a) + v * math.sin(a); V.append(q + d * R_[k]); N.append(d); C.append(c)
        m = len(Q); i = np.arange(m - 1)[:, None] * n; j = np.arange(n)[None]; F = np.stack([(i + j).ravel(), (i + (j + 1) % n).ravel(), (i + n + (j + 1) % n).ravel(), (i + n + j).ravel()], 1); s.add(np.array(V), F, np.array(C), mat, N=np.array(N)).visible_shadow = shadow; return Q
    def ball(s, c, r, col, mat='skin', n=16, stretch=(1, 1, 1)):
        A = np.linspace(0, 2 * math.pi, n + 1); B = np.linspace(-math.pi / 2, math.pi / 2, n // 2 + 1); d = np.array([(math.cos(b) * math.cos(a), math.cos(b) * math.sin(a), math.sin(b)) for b in B for a in A]); w = n + 1; F = np.array([(j * w + i, j * w + i + 1, j * w + w + i + 1, j * w + w + i) for j in range(len(B) - 1) for i in range(n)]); s.add(np.asarray(c, float) + d * r * np.asarray(stretch, float), F, col, mat, N=d / np.asarray(stretch, float))
    def lathe(s, prof, col, mat='metal', c=(0, 0, 0), up=(0, 0, 1), n=24, smooth=True):
        """(半径, 高さ, 色) の並びを回転させた形。色は省略できる"""
        M = rot_to((0, 0, 1), up); A = np.linspace(0, 2 * math.pi, n + 1); V = np.array([(p[0] * math.cos(a), p[0] * math.sin(a), p[1]) for p in prof for a in A]) @ M.T + np.asarray(c, float); C = np.array([rgb(p[2] if len(p) > 2 else col) for p in prof for a in A]); w = n + 1; s.add(V, np.array([(j * w + i, j * w + i + 1, j * w + w + i + 1, j * w + w + i) for j in range(len(prof) - 1) for i in range(n)]), C, mat, smooth=smooth)
    def slab(s, pts, th, col, mat='metal', n=(0, -1, 0), bevel=.25, edge=1.25):
        """輪郭 pts（立体の座標、反時計回り）を持つ板。n は表の向き、th は厚みの半分"""
        P = np.asarray(pts, float); n = unit(np.asarray(n, float)); c = P.mean(0); m = len(P); I = P + (c - P) * bevel; V = np.concatenate([I + n * th, P, I - n * th]); T = np.array(rgb(col)); C = np.concatenate([np.tile(T, (m, 1)), np.tile(np.clip(T * edge, 0, 1), (m, 1)), np.tile(T * .8, (m, 1))]); i = np.arange(m); j = (i + 1) % m; W, F3, Cc = [], [], []
        def tri(a, b, d): W.extend([V[a], V[b], V[d]]); Cc.extend([C[a], C[b], C[d]])
        for k in range(1, m - 1): tri(0, k, k + 1); tri(2 * m, 2 * m + k + 1, 2 * m + k)
        for k in range(m): k2 = (k + 1) % m; tri(k, m + k, m + k2); tri(k, m + k2, k2); tri(m + k, 2 * m + k, 2 * m + k2); tri(m + k, 2 * m + k2, m + k2)
        s.add(np.array(W), np.arange(len(W)).reshape(-1, 3), np.array(Cc), mat, smooth=False)
    def lamp(s, c, power, col, size=1.): s.lamps.append((np.asarray(c, float), power, col, size))
    def mark(s, name, p): s.marks[name] = np.asarray(p, float)
    # ---- 描画 ----
    def shoot(s, w, h=None, foot=2., tilt=11, spp=20, cx=0., samples=None):
        """w×h（基準画素）の枠に描画する。原点は、横の中央、下端から foot の高さ。戻り値は変換前の素材"""
        h = h or w; sc = bpy.context.scene; r = sc.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y, r.resolution_percentage = w * 2 * SS, h * 2 * SS, 100; c = sc.cycles; c.samples = spp; c.use_denoising = False; c.max_bounces = 3; c.transparent_max_bounces = 6; c.sample_clamp_indirect = 3; c.use_adaptive_sampling = False; r.film_transparent = True; r.filter_size = .8; sc.view_settings.view_transform = 'Standard'; r.use_persistent_data = False
        a = math.radians(tilt); d = bpy.data.cameras.new('c'); d.type = 'ORTHO'; d.ortho_scale = max(w, h); d.clip_end = 2000; o = bpy.data.objects.new('c', d); sc.collection.objects.link(o); sc.camera = o; o.rotation_euler = (math.pi / 2 - a, 0, 0); s.view = (np.array([1., 0, 0]), np.array([0, math.sin(a), math.cos(a)]), np.array([0, math.cos(a), -math.sin(a)])); ctr = np.array([cx, 0, 0]) + s.view[1] * (h / 2 - foot); s.eye = ctr - s.view[2] * 500; o.location = tuple(s.eye); s.frame = (w, h, foot, cx)
        for k in ('key', 'fill', 'rim', 'rim2'):
            e, q, v = s.light[k]
            if e: l = bpy.data.lights.new(k, 'SUN'); l.energy = e; l.color = lin(rgb(q)); l.angle = .12 if k == 'key' else .4; b = bpy.data.objects.new(k, l); b.rotation_euler = Vector(v).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(b)
        t = math.radians(s.turn); T = np.array([[math.cos(t), -math.sin(t), 0], [math.sin(t), math.cos(t), 0], [0, 0, 1]])
        for p, e, q, z in s.lamps: l = bpy.data.lights.new('p', 'POINT'); l.energy = e * 100; l.color = lin(rgb(q)); l.shadow_soft_size = z; b = bpy.data.objects.new('p', l); b.location = T @ p; sc.collection.objects.link(b)
        w_ = bpy.data.worlds.new('w'); sc.world = w_; w_.use_nodes = True; N, K = w_.node_tree.nodes, w_.node_tree.links; g = N.new('ShaderNodeTexCoord'); x = N.new('ShaderNodeSeparateXYZ'); m = N.new('ShaderNodeValToRGB'); q = N.new('ShaderNodeMapRange'); q.inputs[1].default_value = -1; K.new(g.outputs['Generated'], x.inputs[0]); K.new(x.outputs['Z'], q.inputs[0]); K.new(q.outputs[0], m.inputs[0]); top, low, e = s.light['sky']; m.color_ramp.elements[0].color = (*lin(rgb(low)), 1); m.color_ramp.elements[1].color = (*lin(rgb(top)), 1); b = next(n for n in N if n.type == 'BACKGROUND'); K.new(m.outputs[0], b.inputs[0]); b.inputs[1].default_value = e
        v = sc.view_layers[0]; v.use_pass_z = True; i = r.image_settings; i.media_type = 'MULTI_LAYER_IMAGE'; i.file_format = 'OPEN_EXR_MULTILAYER'; i.color_depth = '32'; f = tempfile.mktemp('.exr'); r.filepath = f; r.threads_mode = 'AUTO'
        with quiet(): bpy.ops.render.render(write_still=True)
        P = {q.name().split('.')[-1]: q.channels for q in OpenEXR.File(f).parts}; c = list(P['Combined'].values())[0].pixels.astype(np.float32); z = list(P['Depth'].values())[0].pixels.astype(np.float32); os.remove(f)
        pts = {}
        for k, p in s.marks.items(): u = T @ p; pts[k] = (round(float(w / 2 + (u - ctr) @ s.view[0]), 2), round(float(h / 2 - (u - ctr) @ s.view[1]), 2))
        return dict(c=c, z=z, marks=pts)

def _hard():
    import clay
    return clay.HARD
def _vary(R, n, v):
    """1本ごとの明るさの違い。塗り分け（cel.py）の場合は3段階に限る"""
    u = R.uniform(-1, 1, (n, 1)); return 1 + v * (np.round(u * 1.2) * .9 if _hard() else u)

class quiet:
    """Blender の経過表示を抑える"""
    def __enter__(s): sys.stdout.flush(); s.o = os.dup(1); s.n = os.open(os.devnull, os.O_WRONLY); os.dup2(s.n, 1)
    def __exit__(s, *a): os.dup2(s.o, 1); os.close(s.o); os.close(s.n)

# ---- ドット絵への変換 ----
def lab(c): l = np.cbrt(np.clip(lin(c), 0, None) @ np.array([[.4122, .2119, .0883], [.5363, .6807, .2817], [.0514, .1074, .6300]])); return l @ np.array([[.2105, 1.9780, .0259], [.7936, -2.4286, .7828], [-.0041, .4506, -.8087]])
def dots(o, edge=1.2, line=.5, sat=1.12, sharp=.55, gain=1.0, ink='#140f1e', outline=True, dy=0):
    """1枚を、輪郭の整ったドット単位の色へ縮小する。戻り値は (色, 不透明か)"""
    c, z = o['c'], o['z']; H, W = c.shape[0] // SS, c.shape[1] // SS; b = c.reshape(H, SS, W, SS, 4); A = b[..., 3].mean((1, 3)); m = A > .5; rgb_ = srgb(b[..., :3].sum((1, 3)) / np.maximum(b[..., 3].sum((1, 3)), 1e-4)[..., None] * gain); zz = np.where(c[..., 3] > .5, z, 1e6).reshape(H, SS, W, SS); zc = np.median(zz.transpose(0, 2, 1, 3).reshape(H, W, -1), -1); zc = np.where(m, zc, 1e6)
    out = np.clip(rgb_, 0, 1.4) # 明るい部分は、色味を保ったまま抑える
    pk = np.maximum(out.max(-1, keepdims=True), 1e-6); out = np.where(pk > 1, out / pk + (1 - out / pk) * np.clip((pk - 1) * 1.1, 0, .8), out)
    def near(a, fill):
        p = np.pad(a, [(1, 1), (1, 1)] + [(0, 0)] * (a.ndim - 2), constant_values=fill); return p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]
    if sharp: # 周囲との差を強め、面の切り替わりをはっきりさせる
        n = near(np.where(m[..., None], out, 0), 0); k = near(m.astype(float), 0); s_, q = sum(n), sum(k)[..., None]; avg = np.where(q > 0, s_ / np.maximum(q, 1), out); out = np.clip(out + (out - avg) * sharp, 0, 1)
    g = out @ np.array([.3, .59, .11]); out = np.clip(g[..., None] + (out - g[..., None]) * sat, 0, 1); out = out * out * (3 - 2 * out) * .35 + out * .65
    e = np.zeros((H, W)) # 手前の部品との境目
    for q in near(zc, 1e6): e = np.maximum(e, np.clip((zc - q - edge) / 1.5, 0, 1) * (q < 1e5))
    out = out * (1 - line * (e * m)[..., None])
    if outline:
        dark = np.array(rgb(ink)); n = near(np.where(m[..., None], out, 9), 9); lum = np.stack([x.sum(-1) for x in n]); i = lum.argmin(0); c0 = np.take_along_axis(np.stack(n), i[None, ..., None], 0)[0]; r = ~m & (lum.min(0) < 9); out = np.where(r[..., None], np.clip(c0, 0, 1) * .22 + dark * .78, out); m = m | r
    return out, m
def palette(frames, n=56, seed=1):
    """全ての枠に共通の色へまとめ、透過付きの画像の一覧にする"""
    X = np.concatenate([o[m] for o, m in frames]); q = lab(X) * (1, 1.5, 1.5); rng = np.random.default_rng(seed); s = q[rng.choice(len(q), min(len(q), 30000), False)]; c, _ = kmeans2(s, n, 16, minit='++', seed=seed); i = cKDTree(c).query(q)[1]; cnt = np.maximum(np.bincount(i, minlength=n), 1)[:, None]; pal = np.stack([np.bincount(i, X[:, k], n) for k in range(3)], 1) / cnt; out, a = [], 0
    for o, m in frames: k = m.sum(); im = np.zeros(m.shape + (4,), np.uint8); im[m, :3] = (np.clip(pal[i[a:a + k]], 0, 1) * 255).round(); im[m, 3] = 255; a += k; out.append(Image.fromarray(im, 'RGBA'))
    return out
def strip(ims, cols=None):
    """枠を横に並べる。cols を渡すと、その数で折り返す"""
    w, h = ims[0].size; cols = cols or len(ims); o = Image.new('RGBA', (w * cols, h * math.ceil(len(ims) / cols)))
    for i, m in enumerate(ims): o.paste(m, (i % cols * w, i // cols * h))
    return o
def save(im, path):
    """色数の少ない PNG として保存する"""
    a = np.array(im); u, i = np.unique(a.reshape(-1, 4), axis=0, return_inverse=True)
    if len(u) > 256: im.save(path, optimize=True); return
    o = Image.fromarray(i.reshape(a.shape[:2]).astype(np.uint8), 'P'); o.putpalette(u[:, :3].astype(np.uint8).tobytes()); k = int(np.nonzero(u[:, 3] == 0)[0][0]) if (u[:, 3] == 0).any() else None; o.save(path, optimize=True, **({} if k is None else dict(transparency=k)))
