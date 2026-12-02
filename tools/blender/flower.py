"""파라메트릭 꽃 생성기 (Blender headless).

사용: blender -b -P tools/blender/flower.py -- <preset> <out.glb> [render.png]
꽃잎(곡면 시트) + 구슬 수술 + 줄기 + 리본 덩굴 + 파편. 프리셋 수치만 바꿔 10종을 만든다.
"""
import math
import random
import sys

import bpy
from mathutils import Matrix, Vector

PRESETS = {
    "glass": dict(
        seed=7,
        petals=10, petal_len=(1.6, 2.5), petal_w=0.34, rise=0.75, curl=(0.8, 2.6), twist=1.6, cup=0.12,
        stamens=30, stamen_len=(0.4, 0.75), tilt=0.45,
        stem_h=2.1, stem_r=0.024, ribbons=2, shards=9,
        mat=dict(color=(0.95, 0.96, 1.0), transmission=1.0, roughness=0.02, ior=1.5, thin_film=420.0, dispersion=0.4),
        core=(1.0, 0.92, 0.85), core_strength=6.0,
    ),
}


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def set_input(node, names, value):
    for n in names if isinstance(names, (list, tuple)) else [names]:
        if n in node.inputs:
            node.inputs[n].default_value = value
            return


def make_material(name, m, emission_color=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    set_input(bsdf, "Base Color", (*m["color"], 1))
    set_input(bsdf, ["Transmission Weight", "Transmission"], m["transmission"])
    set_input(bsdf, "Roughness", m["roughness"])
    set_input(bsdf, "IOR", m["ior"])
    set_input(bsdf, "Thin Film Thickness", m.get("thin_film", 0.0))
    set_input(bsdf, "Dispersion", m.get("dispersion", 0.0))
    if emission_color:
        set_input(bsdf, ["Emission Color", "Emission"], (*emission_color, 1))
        set_input(bsdf, "Emission Strength", emission_strength)
    return mat


def mesh_obj(name, verts, faces, mat):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    for p in me.polygons:
        p.use_smooth = True
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    ob.data.materials.append(mat)
    return ob


def petal(name, length, width, rise, curl, twist, cup, azimuth, mat, nu=48, nv=11):
    """곡면 꽃잎: 중심선(올라갔다 젖혀짐) + 폭 프로파일(뾰족 끝) + 오목함 + 비틀림."""
    # 중심선 적분 (r: 바깥, h: 위)
    pts, ang = [], []
    r = h = 0.0
    ds = length / nu
    for i in range(nu + 1):
        u = i / nu
        th = rise - curl * u * u
        pts.append((r, h))
        ang.append(th)
        r += math.cos(th) * ds
        h += math.sin(th) * ds
    verts = []
    for i in range(nu + 1):
        u = i / nu
        w = width * (u ** 0.5) * ((1 - u) ** 1.2) / 0.357
        th, phi = ang[i], twist * u * u
        T = Vector((math.cos(th), 0, math.sin(th)))
        N = Vector((-math.sin(th), 0, math.cos(th)))
        S = Vector((0, 1, 0))
        side = S * math.cos(phi) + N * math.sin(phi)
        nrm = -S * math.sin(phi) + N * math.cos(phi)
        C = Vector((pts[i][0], 0, pts[i][1]))
        for j in range(nv):
            v = -1 + 2 * j / (nv - 1)
            x = v * w
            verts.append(C + side * x + nrm * (cup * x * x / max(width, 1e-4)))
    faces = [
        (i * nv + j, i * nv + j + 1, (i + 1) * nv + j + 1, (i + 1) * nv + j)
        for i in range(nu) for j in range(nv - 1)
    ]
    rot = Matrix.Rotation(azimuth, 3, "Z")
    ob = mesh_obj(name, [rot @ p for p in verts], faces, mat)
    sol = ob.modifiers.new("thick", "SOLIDIFY")
    sol.thickness = 0.008
    sol.offset = 0
    return ob


def curve_obj(name, points, bevel, mat, extrude=0.0, tilt=0.0):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = bevel
    cu.bevel_resolution = 3
    cu.extrude = extrude
    cu.resolution_u = 16
    sp = cu.splines.new("NURBS")
    sp.points.add(len(points) - 1)
    for k, p in enumerate(points):
        sp.points[k].co = (*p, 1)
        sp.points[k].tilt = tilt * k / max(len(points) - 1, 1)
    sp.use_endpoint_u = True
    sp.order_u = min(4, len(points))
    ob = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(ob)
    ob.data.materials.append(mat)
    return ob


def bead(name, loc, radius, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=radius, location=loc)
    ob = bpy.context.active_object
    ob.name = name
    ob.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return ob


def shard(name, loc, size, rng, mat):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=size * 0.5, location=loc)
    ob = bpy.context.active_object
    ob.name = name
    ob.scale = (0.35, 0.25, 1.0)
    ob.rotation_euler = (rng.uniform(0, 6.28), rng.uniform(0, 6.28), rng.uniform(0, 6.28))
    ob.data.materials.append(mat)
    return ob


def build(p):
    rng = random.Random(p["seed"])
    glass = make_material("petal", p["mat"])
    core_mat = make_material("core", p["mat"], p["core"], p["core_strength"])
    H = p["stem_h"]
    head = Vector((0, 0, H))
    R = Matrix.Rotation(p["tilt"], 3, "X")
    hp = lambda v: head + R @ v  # 꽃머리 기울기(정면을 향함)
    objs = []

    # 꽃잎: 안쪽/바깥쪽 두 겹, 길이·각도 무작위
    for k in range(p["petals"]):
        az = 2 * math.pi * k / p["petals"] + rng.uniform(-0.2, 0.2)
        inner = k % 2 == 0
        ob = petal(
            f"petal_{k}", rng.uniform(*p["petal_len"]) * (0.85 if inner else 1.0),
            p["petal_w"] * rng.uniform(0.85, 1.15), p["rise"] + (0.25 if inner else 0) + rng.uniform(-0.1, 0.1),
            rng.uniform(*p["curl"]), p["twist"] * rng.uniform(-1, 1), p["cup"], az, glass,
        )
        ob.location = head
        ob.rotation_euler = (p["tilt"], 0, 0)
        objs.append(ob)

    # 수술: 중심에서 위·바깥으로 휘는 가는 관 + 끝 구슬
    for k in range(p["stamens"]):
        az = rng.uniform(0, 2 * math.pi)
        L = rng.uniform(*p["stamen_len"])
        out = rng.uniform(0.25, 0.6)
        d = Vector((math.cos(az), math.sin(az), 0))
        pts = [hp(Vector()), hp(d * L * out * 0.3 + Vector((0, 0, L * 0.5))), hp(d * L * out + Vector((0, 0, L)))]
        objs.append(curve_obj(f"stamen_{k}", [tuple(v) for v in pts], 0.0035, core_mat))
        objs.append(bead(f"anther_{k}", pts[-1], rng.uniform(0.012, 0.02), glass))

    # 발광 코어
    objs.append(bead("core", hp(Vector((0, 0, 0.05))), 0.07, core_mat))

    # 줄기: S자
    stem_pts = [(0.0, 0.0, 0.0), (0.25, 0.05, H * 0.25), (-0.2, -0.05, H * 0.55), (0.12, 0.0, H * 0.8), tuple(head)]
    objs.append(curve_obj("stem", stem_pts, p["stem_r"], glass))

    # 리본 덩굴: 줄기를 감는 납작한 띠
    for k in range(p["ribbons"]):
        ph = rng.uniform(0, 6.28)
        rad = rng.uniform(0.35, 0.8)
        z0, z1 = 0.0, rng.uniform(0.7, 0.95) * H
        pts = []
        for t in range(9):
            s = t / 8
            a = ph + s * rng.uniform(4, 7)
            pts.append((math.cos(a) * rad * (1 - 0.5 * s), math.sin(a) * rad * (1 - 0.5 * s), z0 + (z1 - z0) * s))
        objs.append(curve_obj(f"ribbon_{k}", pts, 0.0, glass, extrude=0.05, tilt=rng.uniform(2, 5)))

    # 떠 있는 파편
    for k in range(p["shards"]):
        a = rng.uniform(0, 6.28)
        rr = rng.uniform(1.0, 1.9)
        loc = (math.cos(a) * rr, math.sin(a) * rr * 0.6, rng.uniform(0.3, H + 1.2))
        objs.append(shard(f"shard_{k}", loc, rng.uniform(0.12, 0.25), rng, glass))

    # 커브·모디파이어 → 메시 (glTF는 메시만)
    bpy.ops.object.select_all(action="DESELECT")
    for ob in objs:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.convert(target="MESH")
    return [o for o in bpy.context.selected_objects]


def render(path):
    import os

    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = 96
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 16
    sc.cycles.transmission_bounces = 16
    sc.render.resolution_x, sc.render.resolution_y = 800, 1000
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Punchy" if "AgX - Punchy" in [
        i.identifier for i in sc.view_settings.bl_rna.properties["look"].enum_items] else "None"

    # 조명: 내장 스튜디오 HDRI로 반사만, 카메라엔 검은 배경
    world = bpy.data.worlds.new("w")
    sc.world = world
    world.use_nodes = True
    nt = world.node_tree
    bg = nt.nodes["Background"]
    hdr_dir = bpy.utils.system_resource("DATAFILES", path="studiolights/world")
    hdrs = sorted(f for f in os.listdir(hdr_dir) if f.endswith(".exr"))
    env = nt.nodes.new("ShaderNodeTexEnvironment")
    env.image = bpy.data.images.load(os.path.join(hdr_dir, "city.exr" if "city.exr" in hdrs else hdrs[0]))
    nt.links.new(env.outputs["Color"], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = 1.2
    lp = nt.nodes.new("ShaderNodeLightPath")
    black = nt.nodes.new("ShaderNodeBackground")
    black.inputs["Color"].default_value = (0, 0, 0, 1)
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(lp.outputs["Is Camera Ray"], mix.inputs["Fac"])
    nt.links.new(bg.outputs["Background"], mix.inputs[1])
    nt.links.new(black.outputs["Background"], mix.inputs[2])
    nt.links.new(mix.outputs["Shader"], nt.nodes["World Output"].inputs["Surface"])

    for loc, e, sz in [((3, -3, 5), 900, 2), ((-4, -1, 3), 500, 3), ((0, 4, 4), 1500, 2), ((-3, 3, 1), 900, 2)]:
        ld = bpy.data.lights.new("a", "AREA")
        ld.energy, ld.size = e, sz
        lo = bpy.data.objects.new("a", ld)
        lo.location = loc
        lo.rotation_euler = (Vector((0, 0, 2)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        sc.collection.objects.link(lo)

    cd = bpy.data.cameras.new("cam")
    cd.lens = 50
    cam = bpy.data.objects.new("cam", cd)
    sc.collection.objects.link(cam)
    cam.location = (0, -8.5, 2.4)
    cam.rotation_euler = (Vector((0, 0, 1.75)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    sc.camera = cam
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)


def main():
    argv = sys.argv[sys.argv.index("--") + 1:]
    import os
    preset, out = argv[0], os.path.abspath(argv[1])
    png = os.path.abspath(argv[2]) if len(argv) > 2 else None
    reset()
    objs = build(PRESETS[preset])
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", use_selection=True, export_apply=True)
    print(f"[flower] {preset}: {len(objs)} objects -> {out}")
    if png:
        render(png)
        print(f"[flower] render -> {png}")


if __name__ == "__main__":
    main()
