"""Meshy 유리꽃 다듬기: 메시 정리 + 유리 재질 + 발광 중심 + 물방울/파편 → 웹 GLB, 원본 구도 렌더.

사용: [PLANT_KIND=fire] blender -b -P tools/blender/refine_glass.py -- <meshy.glb> <out.glb> [render.png]
PLANT_KIND(기본 glass)로 식물별 장식을 고른다. 소재 질감 자체는 웹 셰이더(src/components/three/Specimen.tsx)가 담당.
"""
import math
import os
import random
import sys

import bpy
from mathutils import Vector

args = [os.path.abspath(a) for a in sys.argv[sys.argv.index("--") + 1:]]
SRC, OUT = args[0], args[1]
PNG = args[2] if len(args) > 2 else None
H = 3.6  # 정규화 높이
rng = random.Random(3)


def inp(node, name, value):
    if name in node.inputs:
        node.inputs[name].default_value = value


# ── 1. 불러오기·정규화 ─────────────────────────────
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
flower = next(o for o in bpy.context.scene.objects if o.type == "MESH")
bpy.ops.object.select_all(action="DESELECT")
flower.select_set(True)
bpy.context.view_layer.objects.active = flower
bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for o in list(bpy.context.scene.objects):
    if o is not flower:
        bpy.data.objects.remove(o)
bb = [Vector(c) for c in flower.bound_box]
lo = Vector([min(p[i] for p in bb) for i in range(3)])
hi = Vector([max(p[i] for p in bb) for i in range(3)])
s = H / (hi.z - lo.z)
flower.location = -Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z)) * s
flower.scale = (s, s, s)
bpy.ops.object.transform_apply(location=True, scale=True)
flower.name = "glass_flower"

# ── 2. 메시 정리: 중복 정점 병합, 경량화, 각도 기반 스무딩 ──
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.mesh.remove_doubles(threshold=0.0005)
bpy.ops.object.mode_set(mode="OBJECT")
dec = flower.modifiers.new("dec", "DECIMATE")
dec.ratio = 0.16
bpy.ops.object.modifier_apply(modifier="dec")
bpy.ops.object.shade_smooth_by_angle(angle=math.radians(50))
print("[refine] faces", len(flower.data.polygons))

# ── 3. 재질: Meshy 노멀맵만 살리고 유리로 교체 ─────────
old = flower.data.materials[0]
normal_img = None
for n in old.node_tree.nodes:
    if n.type == "TEX_IMAGE" and any(l.to_node.type == "NORMAL_MAP" for l in n.outputs["Color"].links):
        normal_img = n.image
if normal_img:
    normal_img.scale(1024, 1024)
    normal_img.pack()  # 축소한 픽셀을 내보내기에 반영

glass = bpy.data.materials.new("glass")
glass.use_nodes = True
nt = glass.node_tree
b = nt.nodes["Principled BSDF"]
inp(b, "Base Color", (1, 1, 1, 1))
inp(b, "Transmission Weight", 1.0)
inp(b, "Roughness", 0.025)
inp(b, "IOR", 1.5)
inp(b, "Dispersion", 0.6)
inp(b, "Thin Film Thickness", 480.0)
inp(b, "Thin Film IOR", 1.4)
if normal_img:
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = normal_img
    normal_img.colorspace_settings.name = "Non-Color"
    nm = nt.nodes.new("ShaderNodeNormalMap")
    nm.inputs["Strength"].default_value = 0.7
    nt.links.new(tex.outputs["Color"], nm.inputs["Color"])
    nt.links.new(nm.outputs["Normal"], b.inputs["Normal"])
flower.data.materials.clear()
flower.data.materials.append(glass)
for im in list(bpy.data.images):
    if im is not normal_img:
        bpy.data.images.remove(im)

# ── 4. 꽃 중심 찾기: 정면에서 꽃머리 쪽으로 레이캐스트 ──
deps = bpy.context.evaluated_depsgraph_get()
center = None
for zf in (0.62, 0.6, 0.65, 0.58, 0.68):
    for xo in (0.0, -0.05, 0.05, -0.1, 0.1):
        hit, loc, *_ = bpy.context.scene.ray_cast(deps, Vector((xo, -20, H * zf)), Vector((0, 1, 0)))
        if hit:
            center = loc
            break
    if center:
        break
center = center or Vector((0, 0, H * 0.62))
CENTER_OVERRIDE = os.environ.get("FLOWER_CENTER")
if CENTER_OVERRIDE:
    center = Vector(map(float, CENTER_OVERRIDE.split(",")))
print("[refine] center", tuple(round(c, 3) for c in center))

extras = []
core_mat = bpy.data.materials.new("core")
core_mat.use_nodes = True
cb = core_mat.node_tree.nodes["Principled BSDF"]
inp(cb, "Base Color", (1, 0.9, 0.95, 1))
inp(cb, "Emission Color", (1, 0.86, 0.92, 1))
inp(cb, "Emission Strength", 25.0)
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.07, location=center + Vector((0, -0.05, 0)))
core = bpy.context.active_object
core.name = "core_glow"
core.data.materials.append(core_mat)
extras.append(core)

# ── 5. 식물별 장식 ─────────────────────────────
# (물방울 수, 물방울 크기 배율, 파편 수, 발광 입자 수). 발광 입자는 core 재질(불씨·전기 불꽃)
KIND = os.environ.get("PLANT_KIND", "glass")
EXTRAS = {
    "glass": (28, 1, 7, 0), "water": (28, 1.3, 0, 0), "ice": (0, 1, 12, 0), "metal": (0, 1, 7, 0),
    "fire": (0, 1, 0, 34), "electric": (0, 1, 0, 24), "smoke": (0, 1, 0, 0),
    "silk": (8, 1, 0, 0), "gel": (14, 2.2, 0, 0), "clear": (14, 1, 0, 0),
}
n_drop, drop_scale, n_shard, n_spark = EXTRAS[KIND]
print("[refine] kind", KIND)
for k in range(n_drop + n_spark):
    a = rng.uniform(0, 2 * math.pi)
    r = rng.uniform(0.5, 1.9)
    spark = k >= n_drop
    # 불씨·불꽃은 꽃머리 위쪽으로 치우쳐 떠오르는 느낌
    z = center.z + (abs(math.sin(a)) * r * 1.1 if spark else math.sin(a) * r * 0.9)
    loc = Vector((math.cos(a) * r, rng.uniform(-0.4, 0.4), z))
    rad = rng.uniform(0.006, 0.016) if spark else rng.uniform(0.008, 0.022) * drop_scale
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=rad, location=loc)
    d = bpy.context.active_object
    d.name = f"{'spark' if spark else 'droplet'}_{k}"
    bpy.ops.object.shade_smooth()
    d.data.materials.append(core_mat if spark else glass)
    extras.append(d)
for k in range(n_shard):
    a = rng.uniform(0, 2 * math.pi)
    r = rng.uniform(1.3, 2.0)
    loc = Vector((math.cos(a) * r, rng.uniform(-0.3, 0.3), max(0.25, center.z + math.sin(a) * r * 1.1)))
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=rng.uniform(0.07, 0.12), location=loc)
    sh = bpy.context.active_object
    sh.name = f"shard_{k}"
    sh.scale = (0.4, 0.22, 1.0)
    sh.rotation_euler = (rng.uniform(0, 6.28), rng.uniform(0, 6.28), rng.uniform(0, 6.28))
    sh.data.materials.append(glass)
    extras.append(sh)

# ── 6. 웹 GLB (Draco, 노멀맵 1K WebP) ─────────────
bpy.ops.object.select_all(action="DESELECT")
for o in [flower, *extras]:
    o.select_set(True)
bpy.ops.export_scene.gltf(
    filepath=OUT, export_format="GLB", use_selection=True, export_apply=True,
    export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6,
    export_image_format="WEBP",
)
print("[refine] glb", OUT, os.path.getsize(OUT))


# ── 7. 원본 구도 렌더 ─────────────────────────────
def render(path):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = 160
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 24
    sc.cycles.transmission_bounces = 24
    sc.cycles.glossy_bounces = 12
    sc.cycles.caustics_refractive = True
    sc.render.resolution_x, sc.render.resolution_y = 898, 1122  # 원본 1122x1402 비율
    sc.view_settings.view_transform = "AgX"
    looks = [i.identifier for i in sc.view_settings.bl_rna.properties["look"].enum_items]
    sc.view_settings.look = next((l for l in looks if "Punchy" in l), "None")

    world = bpy.data.worlds.new("w")
    sc.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.0008, 0.0006, 0.0012, 1)

    # 유리에 비칠 광원: 흰색 키·림 + 분홍/보라/청록 악센트
    lights = [
        ((2.5, -3.5, 4.5), 600, 1.5, (1, 1, 1)),
        ((-3.0, -2.5, 3.0), 400, 1.0, (1, 0.55, 0.85)),
        ((0.0, 3.5, 4.0), 750, 2.5, (0.95, 0.9, 1)),
        ((3.5, 2.5, 1.5), 800, 1.5, (0.6, 0.72, 1)),
        ((-3.5, 2.0, 2.5), 800, 1.5, (1, 0.5, 0.85)),
        ((0.0, -2.0, 0.3), 150, 3.0, (1, 1, 1)),
    ]
    for loc, e, size, col in lights:
        ld = bpy.data.lights.new("l", "AREA")
        ld.energy, ld.size, ld.color = e, size, col
        lo_ = bpy.data.objects.new("l", ld)
        lo_.location = loc
        lo_.rotation_euler = (center - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        sc.collection.objects.link(lo_)
    pl = bpy.data.lights.new("core", "POINT")
    pl.energy, pl.color, pl.shadow_soft_size = 120, (1, 0.85, 0.95), 0.1
    plo = bpy.data.objects.new("core", pl)
    plo.location = center + Vector((0, -0.1, 0))
    sc.collection.objects.link(plo)

    # 반사 바닥
    bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, 0))
    fl = bpy.context.active_object
    fm = bpy.data.materials.new("floor")
    fm.use_nodes = True
    fb = fm.node_tree.nodes["Principled BSDF"]
    inp(fb, "Base Color", (0.002, 0.002, 0.003, 1))
    inp(fb, "Roughness", 0.06)
    fl.data.materials.append(fm)

    cd = bpy.data.cameras.new("cam")
    cd.sensor_fit = "VERTICAL"
    cd.lens = 50
    cam = bpy.data.objects.new("cam", cd)
    sc.collection.objects.link(cam)
    cam.location = (0, -10.8, H * 0.6)
    cam.rotation_euler = (Vector((0, 0, H * 0.43)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    sc.camera = cam

    # 컴포지터: 부드러운 빛 번짐 + 별빛 스트릭
    ng = bpy.data.node_groups.new("comp", "CompositorNodeTree")
    ng.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    rl = ng.nodes.new("CompositorNodeRLayers")
    g1 = ng.nodes.new("CompositorNodeGlare")
    inp(g1, "Type", "Bloom")
    inp(g1, "Threshold", 1.0)
    inp(g1, "Strength", 0.4)
    inp(g1, "Size", 0.45)
    g2 = ng.nodes.new("CompositorNodeGlare")
    inp(g2, "Type", "Streaks")
    inp(g2, "Threshold", 6.0)
    inp(g2, "Strength", 0.35)
    inp(g2, "Streaks", 4)
    inp(g2, "Streaks Angle", math.radians(45))
    out = ng.nodes.new("NodeGroupOutput")
    ng.links.new(rl.outputs["Image"], g1.inputs["Image"])
    ng.links.new(g1.outputs["Image"], g2.inputs["Image"])
    ng.links.new(g2.outputs["Image"], out.inputs[0])
    sc.compositing_node_group = ng
    sc.render.use_compositing = True

    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print("[refine] render", path)


if PNG:
    render(PNG)
