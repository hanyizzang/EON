"""GLB 형태 비교용: 회색 모델 정면/옆/뒤/위 4방향을 2x2 한 장으로.
사용: blender -b -P tools/blender/views.py -- <in.glb> <out.png>
"""
import os, sys
import bpy
import numpy as np
from mathutils import Vector

src, out = (os.path.abspath(a) for a in sys.argv[sys.argv.index("--") + 1:][:2])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
ms = [o for o in bpy.context.scene.objects if o.type == "MESH"]
pts = [o.matrix_world @ Vector(c) for o in ms for c in o.bound_box]
lo = Vector([min(p[i] for p in pts) for i in range(3)]); hi = Vector([max(p[i] for p in pts) for i in range(3)])
c, size = (lo + hi) / 2, max(hi - lo) * 1.08
print("TRIS", sum(len(o.data.polygons) for o in ms))
sc = bpy.context.scene
sc.render.engine = "BLENDER_WORKBENCH"
sc.display.shading.light = "STUDIO"
sc.display.shading.show_cavity = True
sc.display.shading.color_type = "SINGLE"
sc.display.shading.single_color = (0.75, 0.75, 0.78)
sc.display.shading.background_type = "VIEWPORT"
sc.display.shading.background_color = (0.02, 0.02, 0.025)
sc.render.resolution_x = sc.render.resolution_y = 640
cd = bpy.data.cameras.new("c"); cd.type = "ORTHO"; cd.ortho_scale = size
cam = bpy.data.objects.new("c", cd); sc.collection.objects.link(cam); sc.camera = cam
tiles = []
for name, d in [("front", (0, -1, 0)), ("side", (1, 0, 0)), ("back", (0, 1, 0)), ("top", (0, -0.001, 1))]:
    cam.location = c + Vector(d) * size * 3
    cam.rotation_euler = (c - cam.location).to_track_quat("-Z", "Y").to_euler()
    p = os.path.join(os.path.dirname(out), f"_v_{os.path.basename(out)}_{name}.png")
    sc.render.filepath = p
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(p); im.reload(); im.pixels[0]
    tiles.append(np.array(im.pixels[:]).reshape(640, 640, 4))
    os.remove(p)
grid = np.concatenate([np.concatenate([tiles[2], tiles[3]], 1), np.concatenate([tiles[0], tiles[1]], 1)], 0)
img = bpy.data.images.new("grid", 1280, 1280, alpha=True)
img.pixels = grid.ravel()
img.filepath_raw = out; img.file_format = "PNG"; img.save()
print("SAVED", out)
