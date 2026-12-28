# 町の立体を組み立てる部品。Blender（bpy）で動作する
import bpy, math
import numpy as np
from mathutils import Matrix, Vector

R = np.random.RandomState(7)
def rgb(h): return tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))
def lin(c): c = np.asarray(c, float); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def mix(a, b, t): return tuple(np.array(a) * (1 - t) + np.array(b) * t)
def C(h, j=0.0):
    """色。j は明るさの揺らぎの幅"""
    c = np.array(rgb(h) if isinstance(h, str) else h)
    return tuple(np.clip(c * (1 + (R.rand() - .5) * 2 * j) + (R.rand(3) - .5) * j * .25, 0, 1)) if j else tuple(c)
def noise3(p, seed=0):
    """滑らかな3次元の雑音（0〜1）"""
    p = np.asarray(p, float); i = np.floor(p).astype(np.int64); f = p - i; f = f * f * (3 - 2 * f)
    def h(a, b, c):
        n = (a * 374761393 + b * 668265263 + c * 2147483647 + seed * 1442695041) & 0xffffffff
        n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
        return ((n ^ (n >> 16)) & 1023) / 1023.
    o = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                w = (f[..., 0] if a else 1 - f[..., 0]) * (f[..., 1] if b else 1 - f[..., 1]) * (f[..., 2] if c else 1 - f[..., 2])
                o = o + w * h(i[..., 0] + a, i[..., 1] + b, i[..., 2] + c)
    return o

# ---- 材質 ----
MATS = {}
def material(name, kind='flat', rough=.8, emit=0, bump=.3, scale=1., moss=0., metal=0., alpha=1.):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; N, K = t.nodes, t.links; b = next(n for n in N if n.type == 'BSDF_PRINCIPLED')
    col = N.new('ShaderNodeVertexColor'); col.layer_name = 'Col'; src = col.outputs['Color']; uv = N.new('ShaderNodeUVMap').outputs['UV']; pos = N.new('ShaderNodeNewGeometry')
    def math_(op, a, c=None, clamp=False):
        n = N.new('ShaderNodeMath'); n.operation = op; n.use_clamp = clamp
        for s, v in zip(n.inputs, (a, c)):
            if v is None: continue
            if isinstance(v, (int, float)): s.default_value = v
            else: K.new(v, s)
        return n.outputs[0]
    def noise(vec, sc, det=3): n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = sc; n.inputs['Detail'].default_value = det; K.new(vec, n.inputs['Vector']); return n.outputs['Fac'] if 'Fac' in n.outputs else n.outputs[0]
    def mul(c, f):
        n = N.new('ShaderNodeVectorMath'); n.operation = 'SCALE'; K.new(c, n.inputs[0]); K.new(f, n.inputs['Scale']) if not isinstance(f, (int, float)) else setattr(n.inputs['Scale'], 'default_value', f); return n.outputs[0]
    def blend(a, c, f):
        n = N.new('ShaderNodeMix'); n.data_type = 'RGBA'; K.new(f, n.inputs[0])
        for i, v in ((6, a), (7, c)):
            if isinstance(v, tuple): n.inputs[i].default_value = (*lin(v), 1)
            else: K.new(v, n.inputs[i])
        return n.outputs[2]
    h = None; P = pos.outputs['Position']
    if kind == 'stone':
        k = N.new('ShaderNodeTexBrick'); K.new(uv, k.inputs['Vector']); k.inputs['Scale'].default_value = 1; k.inputs['Brick Width'].default_value = .78 * scale; k.inputs['Row Height'].default_value = .36 * scale; k.inputs['Mortar Size'].default_value = .035 * scale; k.inputs['Mortar Smooth'].default_value = .2; k.inputs['Bias'].default_value = 0
        for i, v in (('Color1', .74), ('Color2', 1.22), ('Mortar', .38)): k.inputs[i].default_value = (v, v, v, 1)
        n = N.new('ShaderNodeVectorMath'); n.operation = 'MULTIPLY'; K.new(src, n.inputs[0]); K.new(k.outputs['Color'], n.inputs[1]); src = mul(n.outputs[0], math_('ADD', math_('MULTIPLY', noise(P, 1.6), .7), .65)); h = k.outputs['Color']
    elif kind == 'wood':
        s = N.new('ShaderNodeMapping'); s.inputs['Scale'].default_value = (7 * scale, .7 * scale, 1); K.new(uv, s.inputs['Vector']); w = noise(s.outputs[0], 1.3, 4); src = mul(src, math_('ADD', math_('MULTIPLY', w, 1.1), .45)); h = w
    elif kind == 'plaster': w = noise(P, 1.1, 5); src = mul(src, math_('ADD', math_('MULTIPLY', w, .5), .75)); h = w
    elif kind == 'rough': w = noise(P, 2.2 * scale, 5); src = mul(src, math_('ADD', math_('MULTIPLY', w, .8), .6)); h = w
    if moss:
        z = N.new('ShaderNodeSeparateXYZ'); K.new(pos.outputs['Normal'], z.inputs[0]); f = math_('MULTIPLY', math_('SUBTRACT', math_('ADD', math_('MULTIPLY', z.outputs['Z'], .75), math_('MULTIPLY', noise(P, .55, 5), 1.5)), 1.45 - moss), 5, True)
        g = blend((.13, .33, .16), (.50, .66, .22), noise(P, 1.7, 4)); src = blend(src, g, f)
    if h is not None and bump: n = N.new('ShaderNodeBump'); n.inputs['Strength'].default_value = bump; n.inputs['Distance'].default_value = .12; K.new(h, n.inputs['Height']); K.new(n.outputs[0], b.inputs['Normal'])
    if emit >= .8: b.inputs['Base Color'].default_value = (.01, .01, .01, 1) # 光る面は、周囲の灯りの影響を受けない
    else: K.new(src, b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if 'Specular IOR Level' in b.inputs: b.inputs['Specular IOR Level'].default_value = .5 if rough < .5 else .2
    if emit: K.new(src, b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emit
    if alpha < 1: b.inputs['Alpha'].default_value = alpha
    if kind == 'leaf': # 光を透かす葉
        tr = N.new('ShaderNodeBsdfTranslucent'); K.new(src, tr.inputs[0]); mx = N.new('ShaderNodeMixShader'); mx.inputs[0].default_value = .38; out = next(n for n in N if n.type == 'OUTPUT_MATERIAL'); K.new(b.outputs[0], mx.inputs[1]); K.new(tr.outputs[0], mx.inputs[2]); K.new(mx.outputs[0], out.inputs[0])
    MATS[name] = m; return m
def standard():
    material('stone', 'stone', bump=.7); material('mstone', 'stone', bump=.7, moss=.35); material('block', 'rough', bump=.5); material('mblock', 'rough', bump=.5, moss=.45); material('plaster', 'plaster', bump=.25); material('wood', 'wood', .7, bump=.5); material('tile', 'rough', .62, bump=.25); material('mtile', 'rough', .7, bump=.3, moss=.18)
    material('gold', 'flat', .28, metal=.9); material('iron', 'flat', .42, metal=.7); material('cloth', 'rough', .9, bump=.1); material('bark', 'rough', .9, bump=.6, moss=.42); material('barkdry', 'rough', .9, bump=.6, moss=.12); material('leaf', 'leaf', .55); material('ground', 'rough', .95, bump=.4); material('lamp', 'flat', .5, 1.05); material('window', 'flat', .5, .95); material('rune', 'flat', .5, 1.4); material('vein', 'flat', .5, .55); material('void', 'flat', 1); material('glass', 'flat', .12, .55); material('water', 'flat', .06, .16); material('foam', 'flat', .5, .5); material('petal', 'leaf', .6, .18); material('spore', 'flat', .5, 1)

# ---- 形状 ----
class Mesh:
    """面を集め、1つの物体にまとめる。色は面ごとに指定する"""
    def __init__(s, name, idx=0): s.name, s.idx, s.V, s.F, s.M, s.Cc, s.UV, s.S, s.Nn, s.n, s.T = name, idx, [], [], [], [], [], [], [], 0, [Matrix()]
    def push(s, x=0, y=0, z=0, rz=0, rx=0, ry=0, sc=1): s.T.append(s.T[-1] @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(rz), 4, 'Z') @ Matrix.Rotation(math.radians(ry), 4, 'Y') @ Matrix.Rotation(math.radians(rx), 4, 'X') @ Matrix.Scale(sc, 4)); return s
    def pop(s): s.T.pop()
    def add(s, V, F, mat, col, uv=None, smooth=False, nrm=None):
        """V は頂点、F は面、col は1色または面ごとの色"""
        V = np.asarray(V, float).reshape(-1, 3); M = np.array(s.T[-1]); W = V @ M[:3, :3].T + M[:3, 3]
        cols = col if isinstance(col, (list, np.ndarray)) and len(np.shape(col)) == 2 else [col] * len(F)
        for i, f in enumerate(F):
            s.F.append([k + s.n for k in f]); s.M.append(mat); s.Cc.append(cols[i]); s.S.append(smooth)
            if uv is not None: s.UV.append([uv[k] for k in f])
            else:
                a, b, c = V[f[0]], V[f[1]], V[f[-1]]; n = np.cross(b - a, c - a); l = np.linalg.norm(n) + 1e-9; n = n / l
                if abs(n[2]) > .92: s.UV.append([(V[k][0], V[k][1]) for k in f])
                else: t = np.array([-n[1], n[0], 0]); t /= np.linalg.norm(t) + 1e-9; w = np.cross(n, t); s.UV.append([(V[k] @ t, V[k] @ w) for k in f])
            s.Nn.append(None if nrm is None else [M[:3, :3] @ nrm[k] for k in f])
        s.V.append(W); s.n += len(V)
    def box(s, x0, x1, y0, y1, z0, z1, mat, col, taper=0, **k):
        t = taper; V = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0 + t, y0 + t, z1), (x1 - t, y0 + t, z1), (x1 - t, y1 - t, z1), (x0 + t, y1 - t, z1)]
        s.add(V, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], mat, col, **k)
    def beam(s, p, q, w, mat, col, d=None, up=(0, 0, 1)):
        """p から q へ渡す角材。w は幅、d は奥行き"""
        p, q = np.array(p, float), np.array(q, float); a = q - p; L = np.linalg.norm(a); a /= L; up = np.array(up, float)
        if abs(a @ up) > .95: up = np.array([0, 1., 0])
        r = np.cross(a, up); r /= np.linalg.norm(r); u = np.cross(r, a); w2, d2 = w / 2, (d or w) / 2
        V = [p + r * i * w2 + u * j * d2 for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))] + [q + r * i * w2 + u * j * d2 for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        uv = [(0, 0), (w, 0), (w * 2, 0), (w * 3, 0), (0, L), (w, L), (w * 2, L), (w * 3, L)]
        s.add(V, [(0, 1, 2, 3), (7, 6, 5, 4), (4, 5, 1, 0), (5, 6, 2, 1), (6, 7, 3, 2), (7, 4, 0, 3)], mat, col, uv=uv)
    def cyl(s, p, q, r0, r1, mat, col, n=14, cap=True, smooth=True, a0=0, a1=360):
        p, q = np.array(p, float), np.array(q, float); a = q - p; L = np.linalg.norm(a); a /= L + 1e-9; up = np.array([0, 0, 1.]) if abs(a[2]) < .95 else np.array([0, 1., 0]); r = np.cross(up, a); r /= np.linalg.norm(r); u = np.cross(a, r); full = a1 - a0 >= 360
        A = np.radians(np.linspace(a0, a1, n + 1)); ring = lambda c, R_: [c + (r * np.cos(t) + u * np.sin(t)) * R_ for t in A]
        V = ring(p, r0) + ring(q, r1); uv = [(t * max(r0, r1), 0) for t in A] + [(t * max(r0, r1), L) for t in A]; m = n + 1
        s.add(V, [(i, i + 1, m + i + 1, m + i) for i in range(n)], mat, col, uv=uv, smooth=smooth)
        if cap and full:
            for c, R_, o in ((p, r0, 0), (q, r1, 1)):
                if R_ > .001: s.add(ring(c, R_)[:-1], [tuple(range(n)) if o else tuple(range(n))[::-1]], mat, col)
    def lathe(s, prof, mat, col, n=20, smooth=True, c=(0, 0)):
        """(半径, 高さ) の並びを軸の周りに回転させる"""
        A = np.linspace(0, 2 * np.pi, n + 1); V, uv, L = [], [], 0
        for j, (r, z) in enumerate(prof):
            if j: L += math.dist(prof[j - 1], (r, z))
            V += [(c[0] + r * np.cos(t), c[1] + r * np.sin(t), z) for t in A]; uv += [(t * max(r, .3), L) for t in A]
        m = n + 1; s.add(V, [(j * m + i, j * m + i + 1, j * m + m + i + 1, j * m + m + i) for j in range(len(prof) - 1) for i in range(n)], mat, col, uv=uv, smooth=smooth)
    def ball(s, x, y, z, r, mat, col, n=14, sq=1.):
        s.lathe([(max(.001, r * math.sin(math.pi * k / 8)), -r * sq * math.cos(math.pi * k / 8)) for k in range(9)], mat, col, n) if (x, y, z) == (0, 0, 0) else (s.push(x, y, z), s.ball(0, 0, 0, r, mat, col, n, sq), s.pop())
    def tiles(s, f, nu, nt, mat, cols, lift=.09, jit=.12, round_=.35):
        """f(u, t) の曲面に、下から上へ鱗状に瓦を葺く。u は横、t は軒から棟"""
        for j in range(nt):
            for i in range(nu + (j % 2)):
                u0, u1 = (i - .5 * (j % 2)) / nu, (i + 1 - .5 * (j % 2)) / nu; g = .04 / nu; a0, a1 = min(max(u0 + g, 0), 1), min(max(u1 - g, 0), 1)
                if a1 - a0 < .2 / nu: continue
                t0, t1 = j / nt, min((j + 1.35) / nt, 1); k = round_ / nt; um = (a0 + a1) / 2; A, B, D, E, T = (np.array(f(*q), float) for q in ((a0, t0 + k), (a1, t0 + k), (a1, t1), (a0, t1), (um, t0)))
                n = np.cross(B - A, E - A); n /= np.linalg.norm(n) + 1e-9; l = lift * (.8 + .4 * R.rand()); V = [A + n * l, T + n * l * 1.1, B + n * l, D + n * .01, E + n * .01, A, T, B]
                s.add(V, [(0, 1, 2, 3, 4), (5, 6, 1, 0), (6, 7, 2, 1)], mat, C(cols[R.randint(len(cols))], jit))
    def tube(s, pts, rad, mat, col, n=12, sub=6, ridge=0., seed=0, smooth=True, cols=None):
        """曲線に沿った枝や根。ridge は樹皮の溝の深さ"""
        P = np.array(pts, float); m = len(P); Q, W = [], []; r = np.interp(np.linspace(0, m - 1, (m - 1) * sub + 1), range(m), rad) if len(np.shape(rad)) else np.full((m - 1) * sub + 1, rad)
        for i in range(m - 1):
            a, b, c, d = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, m - 1)]
            for t in np.arange(sub) / sub: Q.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
        Q.append(P[-1]); Q = np.array(Q); T = np.gradient(Q, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9; u = np.cross(T[0], [0, 0, 1.] if abs(T[0][2]) < .9 else [0, 1., 0]); u /= np.linalg.norm(u); V, uv, L = [], [], 0; A = np.linspace(0, 2 * np.pi, n + 1)
        for k, (q, t) in enumerate(zip(Q, T)):
            u = u - t * (u @ t); u /= np.linalg.norm(u); v = np.cross(t, u); L += np.linalg.norm(Q[k] - Q[k - 1]) if k else 0
            w = 1 + ridge * (np.abs(((noise3(np.stack([np.cos(A) * n * .12, np.sin(A) * n * .12, np.full(n + 1, L * .16)], -1), seed)) - .5) * 2) * 2 - .8) if ridge else np.ones(n + 1)
            V += [q + (u * np.cos(a) + v * np.sin(a)) * r[k] * w[i] for i, a in enumerate(A)]; uv += [(a * r[k], L) for a in A]
        m = n + 1; F = [(j * m + i, j * m + i + 1, j * m + m + i + 1, j * m + m + i) for j in range(len(Q) - 1) for i in range(n)]
        s.add(V, F, mat, col if cols is None else [cols(np.mean([V[k] for k in f], 0)) for f in F], uv=uv, smooth=smooth); return Q
    def leaves(s, c, rad, n, size, cols, mat='leaf', shell=.55, flat=1., droop=0.):
        """葉の塊。法線を塊の外向きに揃え、柔らかい陰影にする"""
        c = np.array(c, float); rad = np.array(rad if len(np.shape(rad)) else (rad,) * 3, float); d = R.randn(n, 3); d /= np.linalg.norm(d, axis=1)[:, None]; rr = (shell + (1 - shell) * R.rand(n)) ** .7; p = c + d * rad * rr[:, None]; p[:, 2] -= droop * R.rand(n)
        nr = d / rad; nr /= np.linalg.norm(nr, axis=1)[:, None]; unit = lambda v: v / (np.linalg.norm(v, axis=1)[:, None] + 1e-9)
        a = unit(R.randn(n, 3) * .7 + nr); u = unit(np.cross(a, R.randn(n, 3))); v = np.cross(a, u); z = (size * (.65 + .7 * R.rand(n)))[:, None]
        V = np.stack([p - u * z * 1.1, p - v * z * .55, p + u * z * 1.1, p + v * z * .55], 1).reshape(-1, 3); M = np.array(s.T[-1]); W = V @ M[:3, :3].T + M[:3, 3]
        e = np.clip((nr[:, 2] * .5 + .5) * .8 + (rr - .75) * .9 + (R.rand(n) - .5) * .35, 0, .999); cc = np.array([rgb(q) for q in cols])[(e * len(cols)).astype(int)]; cc = np.clip(cc * (.9 + .2 * R.rand(n))[:, None] + (R.rand(n, 3) - .5) * .025, 0, 1); nn = nr @ M[:3, :3].T
        s.F += (np.arange(4 * n).reshape(n, 4) + s.n).tolist(); s.M += [mat] * n; s.Cc += list(cc); s.S += [True] * n; s.UV += [[(0, 0), (1, 0), (1, 1), (0, 1)]] * n; s.Nn += [[q] * 4 for q in nn]; s.V.append(W); s.n += 4 * n
    def build(s, coll=None):
        me = bpy.data.meshes.new(s.name); V = np.concatenate(s.V); me.from_pydata(V.tolist(), [], s.F); names = sorted(set(s.M))
        for n in names: me.materials.append(MATS[n])
        me.polygons.foreach_set('material_index', [names.index(m) for m in s.M]); me.polygons.foreach_set('use_smooth', s.S)
        uv = me.uv_layers.new(name='UV'); uv.data.foreach_set('uv', np.array([c for f in s.UV for c in f], float).ravel())
        col = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); L = np.concatenate([np.tile(np.append(lin(c), 1), (len(f), 1)) for c, f in zip(s.Cc, s.F)]); col.data.foreach_set('color', L.ravel())
        if any(n is not None for n in s.Nn):
            me.update(); base = [None] * len(s.F); nm = []
            for f, n in zip(s.F, s.Nn): nm += [tuple(x) for x in n] if n is not None else [(0, 0, 0)] * len(f)
            me.normals_split_custom_set(nm)
        me.update(); o = bpy.data.objects.new(s.name, me); o.pass_index = s.idx; bpy.context.scene.collection.objects.link(o); return o

def light(kind, loc, energy, color, size=1., rot=None):
    d = bpy.data.lights.new('l', kind); d.energy = energy; d.color = lin(rgb(color)) if isinstance(color, str) else color
    if kind == 'SUN': d.angle = size
    elif kind == 'AREA': d.size = size
    else: d.shadow_soft_size = size
    o = bpy.data.objects.new('l', d); o.location = loc
    if rot is not None: o.rotation_euler = Vector(rot).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.collection.objects.link(o); return o

def setup(w, h, samples, cam, dist_w, horizon, pct=100):
    """cam は視点。dist_w は (距離, その距離で画面に収まる幅)。horizon は上端からの割合"""
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, pct; c = s.cycles; c.samples = samples; c.use_denoising = True; c.max_bounces = 5; c.transparent_max_bounces = 6; c.sample_clamp_indirect = 4; c.use_adaptive_sampling = True; c.adaptive_threshold = .02
    s.render.film_transparent = True; s.view_settings.view_transform = 'Raw' if False else 'Standard'
    d = bpy.data.cameras.new('cam'); o = bpy.data.objects.new('cam', d); s.collection.objects.link(o); o.location = cam; o.rotation_euler = (math.pi / 2, 0, 0); d.sensor_fit = 'HORIZONTAL'; d.sensor_width = 36; d.lens = 36 * dist_w[0] / dist_w[1]; d.clip_end = 1000; d.shift_y = (horizon - .5) * h / w; s.camera = o
    v = s.view_layers[0]; v.use_pass_z = v.use_pass_normal = v.use_pass_object_index = v.use_pass_position = True
    s.render.image_settings.media_type = 'MULTI_LAYER_IMAGE' if hasattr(s.render.image_settings, 'media_type') else None; s.render.image_settings.file_format = 'OPEN_EXR_MULTILAYER'; s.render.image_settings.color_depth = '32'; s.render.threads_mode = 'AUTO'
def world(top, bottom, strength):
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; N, K = w.node_tree.nodes, w.node_tree.links; g = N.new('ShaderNodeTexCoord'); s = N.new('ShaderNodeSeparateXYZ'); r = N.new('ShaderNodeValToRGB'); K.new(g.outputs['Generated'], s.inputs[0]); m = N.new('ShaderNodeMapRange'); m.inputs[1].default_value = -1; K.new(s.outputs['Z'], m.inputs[0]); K.new(m.outputs[0], r.inputs[0])
    r.color_ramp.elements[0].color = (*lin(rgb(bottom)), 1); r.color_ramp.elements[0].position = .4; r.color_ramp.elements[1].color = (*lin(rgb(top)), 1); b = next(n for n in N if n.type == 'BACKGROUND'); K.new(r.outputs[0], b.inputs[0]); b.inputs[1].default_value = strength
def render(path): bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True)
