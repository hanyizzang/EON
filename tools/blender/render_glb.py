"""GLB를 flower.py와 같은 조명·카메라로 렌더 (비교용).
사용: blender -b -P tools/blender/render_glb.py -- <in.glb> <out.png> [preset]
preset을 주면 해당 프리셋 재질로 교체 (예: Meshy 형태 + 유리 재질).
"""
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import flower  # noqa: E402

args = sys.argv[sys.argv.index("--") + 1:]
src, png = os.path.abspath(args[0]), os.path.abspath(args[1])
flower.reset()
bpy.ops.import_scene.gltf(filepath=src)
meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
pts = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
lo = Vector([min(p[i] for p in pts) for i in range(3)])
hi = Vector([max(p[i] for p in pts) for i in range(3)])
s = 3.6 / (hi.z - lo.z)  # flower.py 꽃과 같은 높이로 맞춤
for o in [o for o in bpy.context.scene.objects if o.parent is None]:
    o.scale *= s
    o.location = (o.location - Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))) * s
if len(args) > 2:
    mat = flower.make_material("override", flower.PRESETS[args[2]]["mat"])
    for o in meshes:
        o.data.materials.clear()
        o.data.materials.append(mat)
flower.render(png)
