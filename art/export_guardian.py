"""Join by joint, unwrap into one atlas, bake two ambient-occlusion radii, write guardian.glb and occlusion.png.
python export_guardian.py <out dir>"""
import os
import sys
import math
import time
import bpy
import bmesh
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import guardian
import rig
from kit import MATS

OUT = sys.argv[1]
SIZE = 2048
IDS = list(MATS)
t0 = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
k = guardian.build()

# ---- one mesh per joint, with its own attributes ----
saved, total = {}, {}
for j, obs in k.parts.items():
    for o in obs:
        me = o.data
        tiny = max(o.dimensions) < .075 or (sorted(o.dimensions)[1] < .03)
        wear = np.zeros(len(me.polygons), np.float32)
        me.attributes["wear"].data.foreach_get("value", wear)
        loops = np.zeros(len(me.polygons), np.int32)
        me.polygons.foreach_get("loop_total", loops)
        cut = 0     # round parts carry only as many faces as the one camera can show
        tris = int((loops - 2).sum())
        allow = 10 + sum(p.area for p in me.polygons) * 330
        if not wear.any() and tris > allow * 1.15 and o["m"] not in ("lens", "glow"):
            o.vertex_groups.new(name="round").add(range(len(me.vertices)), 1, "REPLACE")
            cut = tris - max(tris * .18, allow)
        saved[j] = saved.get(j, 0) + cut
        total[j] = total.get(j, 0) + tris
        col = np.zeros((len(me.loops), 4), np.float32)
        col[:, 0] = IDS.index(o["m"]) / 15
        col[:, 1] = np.repeat(wear, loops)
        col[:, 3] = 1
        c = me.color_attributes.new("COL", "FLOAT_COLOR", "CORNER")
        c.data.foreach_set("color", col.ravel())
        a = me.attributes.new("tiny", "BOOLEAN", "FACE")
        a.data.foreach_set("value", np.full(len(me.polygons), tiny))
        me.attributes.remove(me.attributes["wear"])
        me.materials.clear()
        if not me.uv_layers:
            me.uv_layers.new(name="UVMap")
    bpy.ops.object.select_all(action="DESELECT")
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1:
        bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.name = ob.data.name = "m_" + j
    if saved[j] > 30:
        d = ob.modifiers.new("d", "DECIMATE")
        d.ratio, d.vertex_group, d.vertex_group_factor = 1 - saved[j] / total[j], "round", 1000
        bpy.ops.object.modifier_apply(modifier="d")
    k.parts[j] = [ob]
meshes = [v[0] for v in k.parts.values()]
print("triangles", sum(total.values()), "->", sum(len(p.vertices) - 2 for o in meshes for p in o.data.polygons))
print("joined", len(meshes), f"{time.time()-t0:.0f}s", flush=True)

# ---- atlas: everything big gets its own island, rivets and rails share one clean texel ----
bpy.ops.object.select_all(action="DESELECT")
for o in meshes:
    me = o.data
    t = np.zeros(len(me.polygons), bool)
    me.attributes["tiny"].data.foreach_get("value", t)
    me.polygons.foreach_set("select", ~t)
    o.select_set(True)
    sel = np.repeat(~t, np.array([p.loop_total for p in me.polygons]))
    v = np.zeros(len(me.vertices), bool)
    idx = np.zeros(len(me.loops), np.int32)
    me.loops.foreach_get("vertex_index", idx)
    v[idx[sel]] = True
    me.vertices.foreach_set("select", v)
bpy.context.view_layer.objects.active = meshes[0]
sc.tool_settings.mesh_select_mode = (False, False, True)
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.0012, area_weight=0, correct_aspect=False, scale_to_bounds=False)
bpy.ops.object.mode_set(mode="OBJECT")
for o in meshes:
    me = o.data
    t = np.zeros(len(me.polygons), bool)
    me.attributes["tiny"].data.foreach_get("value", t)
    uv = np.zeros(len(me.loops) * 2, np.float32)
    layer = me.uv_layers[0]
    layer.data.foreach_get("uv", uv)
    uv = uv.reshape(-1, 2) * .985 + .0125
    uv[np.repeat(t, np.array([p.loop_total for p in me.polygons]))] = (.004, .004)
    layer.data.foreach_set("uv", uv.ravel())
    me.attributes.remove(me.attributes["tiny"])
print("unwrapped", f"{time.time()-t0:.0f}s", flush=True)

# ---- bake, standing in the open pose with the mirrored half present as an occluder ----
emp = rig.assemble(k)
rig.mirror(k, emp)
rig.stand(emp, True)
bpy.ops.mesh.primitive_plane_add(size=60)
m = bpy.data.materials.new("bake")
m.use_nodes = True
img = bpy.data.images.new("ao", SIZE, SIZE, float_buffer=True)
n = m.node_tree.nodes.new("ShaderNodeTexImage")
n.image = img
m.node_tree.nodes.active = n
for o in meshes:
    o.data.materials.append(m)
sc.world = bpy.data.worlds.new("w")
sc.render.engine = "CYCLES"
sc.cycles.device = "GPU"
pr = bpy.context.preferences.addons["cycles"].preferences
pr.compute_device_type = "CUDA"
pr.get_devices()
for d in pr.devices:
    d.use = d.type == "CUDA"
sc.render.bake.margin = 6
bpy.ops.object.select_all(action="DESELECT")
for o in meshes:
    o.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
ch = []
for dist, spp in ((.22, 160), (3.5, 384)):
    sc.world.light_settings.distance = dist
    sc.cycles.samples = spp
    img.pixels.foreach_set(np.ones(SIZE * SIZE * 4, np.float32))
    bpy.ops.object.bake(type="AO", use_clear=False)
    px = np.zeros(SIZE * SIZE * 4, np.float32)
    img.pixels.foreach_get(px)
    ch.append(px.reshape(SIZE, SIZE, 4)[..., 0].copy())
    print("baked", dist, f"{time.time()-t0:.0f}s", flush=True)
for c in ch:
    c[:20, :20] = .9
# ---- throw away what nothing can ever see, then a light stand-in per joint for the shadow ----
for o in meshes:
    me = o.data
    nl = len(me.loops)
    uv = np.zeros(nl * 2, np.float32)
    me.uv_layers[0].data.foreach_get("uv", uv)
    uv = uv.reshape(-1, 2)
    tot, sta = np.zeros(len(me.polygons), np.int32), np.zeros(len(me.polygons), np.int32)
    me.polygons.foreach_get("loop_total", tot), me.polygons.foreach_get("loop_start", sta)
    big = np.zeros(len(me.polygons), np.float32)
    cen = np.add.reduceat(uv, sta) / tot[:, None]
    owner = np.repeat(np.arange(len(tot)), tot)
    for q, own in ((cen, np.arange(len(tot))), (uv * .85 + cen[owner] * .15, owner), (uv * .5 + cen[owner] * .5, owner)):
        x, y = np.clip((q * SIZE).astype(int), 0, SIZE - 1).T
        np.maximum.at(big, own, ch[1][y, x])
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.faces.ensure_lookup_table()
    dead = [bm.faces[i] for i in np.nonzero(big < .006)[0]] if not o.name.startswith(("m_pauldron", "m_pec", "m_gauntlet", "m_sternum", "m_skirt", "m_jamb", "m_foot", "m_toe")) else []
    bmesh.ops.delete(bm, geom=dead, context="FACES")
    bm.to_mesh(me)
    bm.free()
    print(o.name, len(tot), "->", len(me.polygons), flush=True)
proxies = []
for j in k.joints:
    o = k.parts[j][0]
    p = o.copy()
    p.data = o.data.copy()
    p.name = p.data.name = "shade_" + j
    sc.collection.objects.link(p)
    for nm in ("COL",):
        p.data.color_attributes.remove(p.data.color_attributes[nm])
    while p.data.uv_layers:
        p.data.uv_layers.remove(p.data.uv_layers[0])
    w = p.modifiers.new("w", "WELD"); w.merge_threshold = .004
    d = p.modifiers.new("d", "DECIMATE"); d.ratio = .16
    proxies.append(p)
from PIL import Image
rgb = np.stack([ch[0], ch[1], np.zeros_like(ch[0])], -1)[::-1]
Image.fromarray((np.clip(rgb, 0, 1) * 255 + .5).astype(np.uint8)).save(os.path.join(OUT, "occlusion.png"))

# ---- export the left and centre joints in rest pose, no materials ----
for o in meshes:
    o.data.materials.clear()
for p in proxies:
    p.data.materials.clear()
    p.select_set(True)
for j in k.joints:
    emp[j].rotation_euler = (0, 0, 0)
    emp[j].location = k.joints[j][0] - (k.joints[k.joints[j][1]][0] if k.joints[j][1] else k.joints[j][0] * 0)
bpy.ops.object.select_all(action="DESELECT")
for p in proxies:
    p.select_set(True)
for j in k.joints:
    emp[j].select_set(True)
    k.parts[j][0].select_set(True)
    k.parts[j][0].data.color_attributes.active_color_index = 0
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, "guardian_raw.glb"), use_selection=True, export_materials="NONE", export_yup=True, export_normals=True,
                          export_tangents=False, export_animations=False, export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_apply=True)
print("done", f"{time.time()-t0:.0f}s", os.path.getsize(os.path.join(OUT, "guardian_raw.glb")) // 1024, "KB")
