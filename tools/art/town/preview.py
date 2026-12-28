# 建物の形だけを、短時間で確認する
# 例: python preview.py -- guild,shop 15（施設名、向きの角度。/tmp/p.png に出力）
import sys; sys.argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
import parts, kit, bpy, time
from kit import *
bpy.ops.wm.read_factory_settings(use_empty=True); standard()
t = time.time()
for i, k in enumerate(sys.argv[0].split(',')):
    m = Mesh(k, i + 1); m.push(i * 17, 0, 0, rz=float(sys.argv[1])); getattr(parts, k)(m); o = m.build(); print(k, len(m.F), time.time() - t)
n = len(sys.argv[0].split(','))
g = Mesh('g'); g.box(-60, 90, -40, 60, -2, 0, 'ground', C('#5a8a44')); g.build()
setup(460 * n, 480, 24, ((n - 1) * 8.5, -60, 9), (60, 17 * n + 2), .42)
light('SUN', (0, 0, 0), 3.2, '#ffe0b0', .03, (.55, .75, -.8)); world('#6fa8d8', '#c8b8e0', .7)
bpy.context.scene.render.image_settings.media_type = 'IMAGE'; bpy.context.scene.render.image_settings.file_format = 'PNG'; bpy.context.scene.render.film_transparent = False
render('/tmp/p.png'); print(time.time() - t)
