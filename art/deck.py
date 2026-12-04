"""The landing deck: a weathered pad on a mountain shelf. Ray traced once, from the one camera the site uses.
python deck.py <asset dir> <out dir> <wide|tall|env> [width] [samples] [with guardian.glb]
Assets (Poly Haven, CC0): table_mountain_2_puresky 8k, hangar_concrete_floor 4k, concrete_floor_worn_001 4k."""
import math
import os
import sys
import bpy
import numpy as np
from mathutils import Vector

A, OUT, MODE = sys.argv[1:4]
W = int(sys.argv[4]) if len(sys.argv) > 4 else 960
SPP = int(sys.argv[5]) if len(sys.argv) > 5 else 48
GUARD = sys.argv[6] if len(sys.argv) > 6 else None
# the same numbers live in src/stage/view.ts. x right, y up, z towards the viewer; Blender is (x, -z, y)
CAM, DIST = (0, 2.6, 27), 27
FRAMES = {"wide": (-1.043, .469, .4704, -.1776, 7 / 3), "tall": (-.361, .361, .500, -.463, 3 / 4)}   # edges of the picture one unit in front of the lens
SUN = Vector((.68, .50, .54)).normalized()   # towards the sun
b3 = lambda v: Vector((v[0], -v[2], v[1]))
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene


def material(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    return m, n, l, n["Principled BSDF"]


def mesh(name, v, f, m, smooth=False):
    me = bpy.data.meshes.new(name)
    me.from_pydata(v, [], f)
    me.materials.append(m)
    if smooth:
        me.shade_smooth()
    o = bpy.data.objects.new(name, me)
    sc.collection.objects.link(o)
    return o


# ---------- sky ----------
w = bpy.data.worlds.new("w")
sc.world = w
w.use_nodes = True
n, l = w.node_tree.nodes, w.node_tree.links
tc, mp, env = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeMapping"), n.new("ShaderNodeTexEnvironment")
env.image = bpy.data.images.load(f"{A}/table_mountain_2_puresky.8k.hdr")
mp.inputs["Rotation"].default_value = (0, 0, math.radians(float(os.environ.get("SKY", "-118"))))
cl = n.new("ShaderNodeVectorMath")
cl.operation = "MINIMUM"
cl.inputs[1].default_value = (2.2, 2.2, 2.2)    # the photographed sun goes, a lamp takes over
hs = n.new("ShaderNodeHueSaturation")
hs.inputs["Saturation"].default_value = 1.12
l.new(tc.outputs["Generated"], mp.inputs[0]); l.new(mp.outputs[0], env.inputs[0]); l.new(env.outputs[0], cl.inputs[0]); l.new(cl.outputs[0], hs.inputs["Color"]); l.new(hs.outputs[0], n["Background"].inputs[0])
n["Background"].inputs[1].default_value = 1.0
su = bpy.data.lights.new("sun", "SUN")
su.energy, su.angle, su.color = 5.2, math.radians(.9), (1, .86, .70)
so = bpy.data.objects.new("sun", su)
so.rotation_euler = b3(SUN).to_track_quat("Z", "Y").to_euler()
sc.collection.objects.link(so)

# ---------- deck ----------
m, n, l, b = material("deck")
tc = n.new("ShaderNodeTexCoord")


def tex(name, scale, rot=0, data=True):
    mp = n.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1 / scale,) * 3
    mp.inputs["Rotation"].default_value = (0, 0, rot)
    t = n.new("ShaderNodeTexImage")
    t.image = bpy.data.images.load(f"{A}/{name}.jpg", check_existing=True)
    if data:
        t.image.colorspace_settings.name = "Non-Color"
    l.new(tc.outputs["Object"], mp.inputs[0]); l.new(mp.outputs[0], t.inputs[0])
    return t


def mix(a, c, f, kind="MIX"):
    x = n.new("ShaderNodeMix")
    x.data_type, x.blend_type = "RGBA", kind
    for s, i in ((f, 0), (a, 6), (c, 7)):
        if hasattr(s, "default_value") or hasattr(s, "links"): l.new(s, x.inputs[i])
        else: x.inputs[i].default_value = s
    return x.outputs[2]


def calc(op, a, c=0, d=0):
    x = n.new("ShaderNodeMath")
    x.operation = op
    for i, s in enumerate((a, c, d)):
        if hasattr(s, "links"): l.new(s, x.inputs[i])
        else: x.inputs[i].default_value = s
    return x.outputs[0]


noise = n.new("ShaderNodeTexNoise")
noise.inputs["Scale"].default_value, noise.inputs["Detail"].default_value = .11, 8
l.new(tc.outputs["Object"], noise.inputs["Vector"])
h1, h2 = tex("hangar_concrete_floor_Diffuse", 7.5, 0, False), tex("concrete_floor_worn_001_Diffuse", 6.1, .3, False)
stain = calc("MULTIPLY_ADD", noise.outputs["Fac"], 3.2, -1.15)
col = mix(mix(h1.outputs[0], (1.9, 1.95, 2.0, 1), 1.0, "MULTIPLY"), mix(h2.outputs[0], (.80, .80, .79, 1), 1.0, "MULTIPLY"), stain)
# worn paint: a ring and two approach bars
sx = n.new("ShaderNodeSeparateXYZ")
l.new(tc.outputs["Object"], sx.inputs[0])
X, Y = sx.outputs[0], sx.outputs[1]
rad = calc("SQRT", calc("ADD", calc("MULTIPLY", X, X), calc("MULTIPLY", Y, Y)))
band = lambda v, c, h: calc("LESS_THAN", calc("ABSOLUTE", calc("SUBTRACT", v, c)), h)
ring = calc("MAXIMUM", band(rad, 11.5, .34), band(rad, 12.6, .07))
gapped = calc("MULTIPLY", ring, calc("GREATER_THAN", calc("ABSOLUTE", Y), 1.6))
bars = calc("MULTIPLY", band(calc("ABSOLUTE", X), 17.5, 3.2), calc("MAXIMUM", band(Y, 0, .30), band(calc("ABSOLUTE", Y), .95, .10)))
cn = n.new("ShaderNodeTexNoise")
cn.inputs["Scale"].default_value, cn.inputs["Detail"].default_value, cn.inputs["Roughness"].default_value = 1.3, 12, .72
l.new(tc.outputs["Object"], cn.inputs["Vector"])
worn = n.new("ShaderNodeMapRange")
worn.inputs[1].default_value, worn.inputs[2].default_value, worn.inputs[3].default_value, worn.inputs[4].default_value = .42, .56, .80, .10
l.new(cn.outputs["Fac"], worn.inputs[0])
paint = calc("MULTIPLY", calc("MAXIMUM", gapped, bars), worn.outputs[0])
col = mix(col, (.46, .43, .37, 1), paint)
l.new(col, b.inputs["Base Color"])
r1 = tex("hangar_concrete_floor_Rough", 7.5)
wet = n.new("ShaderNodeMapRange")   # a little damp in the low spots
wet.inputs[1].default_value, wet.inputs[2].default_value, wet.inputs[3].default_value, wet.inputs[4].default_value = .50, .66, 1.0, .50
l.new(noise.outputs["Fac"], wet.inputs[0])
l.new(calc("MULTIPLY", calc("MULTIPLY_ADD", r1.outputs[0], .75, .10), wet.outputs[0]), b.inputs["Roughness"])
nm = n.new("ShaderNodeNormalMap")
nm.inputs["Strength"].default_value = .9
l.new(tex("hangar_concrete_floor_nor_gl", 7.5).outputs[0], nm.inputs["Color"])
l.new(nm.outputs[0], b.inputs["Normal"])
deck = m
m, n, l, b = material("joint")
b.inputs["Base Color"].default_value, b.inputs["Roughness"].default_value = (.012, .012, .013, 1), .9
joint = m
m, n, l, b = material("steel")
b.inputs["Base Color"].default_value, b.inputs["Roughness"].default_value, b.inputs["Metallic"].default_value = (.16, .165, .17, 1), .46, .9
steel = m

P, G, R0 = 6.0, .035, 46    # slab size, gap, deck half size
tops, faces = [], []
rng = np.random.default_rng(3)
for i in range(-9, 9):
    for j in range(-9, 6):
        x0, y0 = i * P + G, j * P + G
        x1, y1 = x0 + P - 2 * G, y0 + P - 2 * G
        z = float(rng.normal(0, .006))
        if max(abs(i + .5), abs(j + .5)) < 2.2: z = 0
        c, k = .03, len(tops)
        tops += [(x0, y0, z - c), (x1, y0, z - c), (x1, y1, z - c), (x0, y1, z - c), (x0 + c, y0 + c, z), (x1 - c, y0 + c, z), (x1 - c, y1 - c, z), (x0 + c, y1 - c, z)]
        faces += [(k + 4, k + 5, k + 6, k + 7)] + [(k + q, k + (q + 1) % 4, k + 4 + (q + 1) % 4, k + 4 + q) for q in range(4)]
mesh("slabs", tops, faces, deck)
xa, xb, ya, yb = -9 * P, 9 * P, -9 * P, 6 * P


def cube(x0, x1, y0, y1, z0, z1, mt, bev=.04):
    v = [(x, y, z) for z in (z0, z1) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))]
    o = mesh("c", v, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], mt)
    if bev:
        q = o.modifiers.new("b", "BEVEL"); q.width, q.segments = bev, 2
    return o


cube(xa, xb, ya, yb, -2.4, -.07, joint, 0)
# the far kerb, with a service rail and lamps that are off in daylight
for i in range(-9, 9):
    cube(i * P + .05, (i + 1) * P - .05, yb + .05, yb + 1.0, -1.4, .55, deck, .06)
    cube(i * P + P / 2 - .22, i * P + P / 2 + .22, yb + .25, yb + .7, .55, .82, steel, .03)
    for s in (.25, .75):
        cube((i + s) * P - .035, (i + s) * P + .035, yb + .75, yb + .82, .5, 1.75, steel, 0)
for z in (1.15, 1.72):
    cube(xa, xb, yb + .74, yb + .83, z - .035, z + .035, steel, 0)

# ---------- mountains: a fan of ground in front of the lens, finest where it is nearest ----------
def value(x, y, seed):
    """Smooth value noise and its slope."""
    g = np.random.default_rng(seed).random((512, 512)).astype(np.float64)
    xi, yi = np.floor(x).astype(int), np.floor(y).astype(int)
    u, v = x - xi, y - yi
    su, sv = u * u * u * (u * (u * 6 - 15) + 10), v * v * v * (v * (v * 6 - 15) + 10)
    du, dv = 30 * u * u * (u * (u - 2) + 1), 30 * v * v * (v * (v - 2) + 1)
    q = lambda i, j: g[(yi + j) & 511, (xi + i) & 511]
    a_, b_, c_, d_ = q(0, 0), q(1, 0), q(0, 1), q(1, 1)
    k1, k2, k4 = b_ - a_, c_ - a_, a_ - b_ - c_ + d_
    return a_ + k1 * su + k2 * sv + k4 * su * sv, du * (k1 + k4 * sv), dv * (k2 + k4 * su)


NA, ND = 3000, 1300
ang = np.radians(np.linspace(-66, 46, NA))
dst = 260 * (9500 / 260) ** np.linspace(0, 1, ND)
aa, dd = np.meshgrid(ang, dst)
xx, yy = np.sin(aa) * dd, np.cos(aa) * dd
px, py = xx / 1500 + 37.3, yy / 1500 + 11.9
h, amp, gx, gy = np.zeros_like(px), 1.0, np.zeros_like(px), np.zeros_like(px)
for o in range(12):     # steep ground keeps less fine detail, which is what water does to rock
    v_, vx, vy = value(px, py, 40 + o)
    gx += vx * .92; gy += vy * .92
    h += amp * v_ / (1 + gx * gx + gy * gy)
    amp *= .50
    px, py = 1.6 * px - 1.2 * py, 1.2 * px + 1.6 * py
h = (h - h.min()) / (h.max() - h.min())
lift = np.interp(dd, [260, 800, 2000, 4200, 9500], [.05, .16, .55, 1.0, 1.7])
side = 1 - .55 * np.exp(-((aa - np.radians(1)) / np.radians(13)) ** 2)    # a saddle behind him, so his outline stays against the sky
z = h ** 1.15 * 1500 * lift * side - 330 - 90 * (1 - lift)
v = np.stack([xx, yy, z], -1).reshape(-1, 3)
me = bpy.data.meshes.new("land")
me.vertices.add(NA * ND)
me.vertices.foreach_set("co", v.astype(np.float32).ravel())
i0 = (np.arange(ND - 1)[:, None] * NA + np.arange(NA - 1)).ravel()
idx = np.stack([i0, i0 + NA, i0 + NA + 1, i0 + 1], -1).astype(np.int32)
me.loops.add(idx.size)
me.loops.foreach_set("vertex_index", idx.ravel())
me.polygons.add(len(idx))
me.polygons.foreach_set("loop_start", np.arange(len(idx), dtype=np.int32) * 4)
me.update(calc_edges=True)
if me.polygons[0].normal.z < 0:
    me.flip_normals()
me.shade_smooth()
m, n, l, b = material("land")
geo = n.new("ShaderNodeNewGeometry")
sn, sp = n.new("ShaderNodeSeparateXYZ"), n.new("ShaderNodeSeparateXYZ")
l.new(geo.outputs["Normal"], sn.inputs[0]); l.new(geo.outputs["Position"], sp.inputs[0])
rk = n.new("ShaderNodeTexNoise")
rk.inputs["Scale"].default_value, rk.inputs["Detail"].default_value, rk.inputs["Roughness"].default_value = .012, 14, .68
l.new(geo.outputs["Position"], rk.inputs["Vector"])
ramp = n.new("ShaderNodeValToRGB")
ramp.color_ramp.elements[0].color, ramp.color_ramp.elements[1].color = (.030, .032, .034, 1), (.17, .155, .135, 1)
ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = .34, .70
l.new(rk.outputs["Fac"], ramp.inputs[0])
sw = n.new("ShaderNodeMapRange")
sw.inputs[1].default_value, sw.inputs[2].default_value = .60, .78
l.new(calc("ADD", sn.outputs[2], calc("MULTIPLY_ADD", rk.outputs["Fac"], .5, -.25)), sw.inputs[0])
hi = n.new("ShaderNodeMapRange")
hi.inputs[1].default_value, hi.inputs[2].default_value = 60, 560
l.new(calc("ADD", sp.outputs[2], calc("MULTIPLY", rk.outputs["Fac"], 260)), hi.inputs[0])
c = mix(ramp.outputs[0], (.78, .80, .84, 1), calc("MULTIPLY", sw.outputs[0], hi.outputs[0]))
l.new(c, b.inputs["Base Color"])
b.inputs["Roughness"].default_value = .85
bp = n.new("ShaderNodeBump")
bp.inputs["Strength"].default_value, bp.inputs["Distance"].default_value = .9, 22
l.new(rk.outputs["Fac"], bp.inputs["Height"]); l.new(bp.outputs[0], b.inputs["Normal"])
# air: distance and valley haze
cd = n.new("ShaderNodeCameraData")
far = calc("SUBTRACT", 1, calc("EXPONENT", calc("MULTIPLY", cd.outputs["View Distance"], -1 / 9000)))
low = n.new("ShaderNodeMapRange")
low.inputs[1].default_value, low.inputs[2].default_value, low.inputs[3].default_value, low.inputs[4].default_value = -380, 60, .90, 0
l.new(sp.outputs[2], low.inputs[0])
f = calc("MAXIMUM", far, calc("MULTIPLY", low.outputs[0], calc("SUBTRACT", 1, calc("EXPONENT", calc("MULTIPLY", cd.outputs["View Distance"], -1 / 900)))))
em = n.new("ShaderNodeEmission")
em.inputs[0].default_value = (.36, .45, .57, 1)
mx = n.new("ShaderNodeMixShader")
l.new(f, mx.inputs[0]); l.new(b.outputs[0], mx.inputs[1]); l.new(em.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], n["Material Output"].inputs[0])
me.materials.append(m)
sc.collection.objects.link(bpy.data.objects.new("land", me))

# ---------- camera and render ----------
cam = bpy.data.cameras.new("c")
co = bpy.data.objects.new("c", cam)
sc.collection.objects.link(co)
sc.camera = co
cam.clip_end = 30000
sc.render.engine = "CYCLES"
cy = sc.cycles
cy.device, cy.samples, cy.use_denoising, cy.denoiser = "GPU", SPP, True, "OPENIMAGEDENOISE"
cy.sample_clamp_indirect = 6
pr = bpy.context.preferences.addons["cycles"].preferences
pr.compute_device_type = "CUDA"
pr.get_devices()
for d in pr.devices:
    d.use = d.type == "CUDA"
if MODE == "env":   # what the machine sees around it, for its reflections
    cam.type = "PANO"
    cam.panorama_type = "EQUIRECTANGULAR"
    co.location, co.rotation_euler = (0, 0, 8.5), (math.pi / 2, 0, 0)
    sc.render.resolution_x, sc.render.resolution_y = W, W // 2
else:
    x0, x1, y1, y0, asp = FRAMES[MODE]
    cam.sensor_fit, cam.sensor_width = "HORIZONTAL", 36
    cam.lens = 36 / (x1 - x0)
    big = max(x1 - x0, y1 - y0)
    cam.sensor_fit = "HORIZONTAL" if x1 - x0 > y1 - y0 else "VERTICAL"
    cam.sensor_height = 36
    cam.lens = 36 / big
    cam.shift_x, cam.shift_y = (x0 + x1) / 2 / big, (y0 + y1) / 2 / big
    co.location, co.rotation_euler = b3(CAM), (math.pi / 2, 0, 0)
    sc.render.resolution_x, sc.render.resolution_y = W, round(W * (y1 - y0) / (x1 - x0))
sc.render.image_settings.file_format = "OPEN_EXR"
sc.render.image_settings.color_depth = "16"
sc.render.filepath = os.path.join(OUT, MODE + ".exr")
bpy.ops.render.render(write_still=True)
print("saved", sc.render.filepath)
