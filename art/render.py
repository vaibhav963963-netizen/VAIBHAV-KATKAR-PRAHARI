"""Look-dev: python render.py out.png view,view [pose]"""
import os
import sys
import bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector
import guardian
import rig

bpy.ops.wm.read_factory_settings(use_empty=True)
k = guardian.build()
sc = bpy.context.scene
emp = rig.assemble(k)
print("TRIS left+centre", sum(len(p.vertices) - 2 for obs in k.parts.values() for o in obs for p in o.data.polygons), "joints", len(emp))
rig.mirror(k, emp)
rig.stand(emp, (sys.argv[3] if len(sys.argv) > 3 else "open") == "open")

w = bpy.data.worlds.new("w")
sc.world = w
w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (.50, .56, .62, 1)
w.node_tree.nodes["Background"].inputs[1].default_value = .35


def area(loc, tgt, size, power, col):
    l = bpy.data.lights.new("a", "AREA")
    l.size, l.energy, l.color = size, power, col
    o = bpy.data.objects.new("a", l)
    sc.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()


area((-7, -9, 13), (0, 0, 7), 5, 1900, (1, .95, .88))
area((9, 6, 11), (0, 0, 7), 6, 2600, (.75, .86, 1))
area((-9, 7, 9), (0, 0, 7), 5, 1800, (.8, .9, 1))
bpy.ops.mesh.primitive_plane_add(size=200)
bpy.context.object.data.materials.append(guardian.mat("frame"))
cam = bpy.data.cameras.new("c")
co = bpy.data.objects.new("c", cam)
sc.collection.objects.link(co)
sc.camera = co
VIEWS = {"front": ((0, -21, 3.2), (0, 0, 5.0), 50, (900, 1000)), "three": ((-9, -17, 1.4), (0, 0, 5.0), 50, (900, 1000)), "back": ((10, 20, 8), (0, 0, 5.9), 42, (900, 1000)),
         "bust": ((-3.2, -7.0, 7.4), (0, -.1, 7.7), 50, (1100, 900)), "head": ((-1.5, -3.8, 8.5), (0, -.1, 8.9), 60, (1000, 900)), "hand": ((4.6, -5, 5.2), (2.1, 0, 4.9), 50, (900, 1000)),
         "legs": ((-6, -9, 3), (0, 0, 2.6), 45, (1000, 1000)), "torso": ((1.8, -7, 6.6), (0, 0, 7.0), 45, (1000, 1000))}
sc.render.engine = "CYCLES"
sc.cycles.denoiser = "OPENIMAGEDENOISE"
sc.cycles.samples, sc.cycles.use_denoising, sc.cycles.device = 48, True, "GPU"
pr = bpy.context.preferences.addons["cycles"].preferences
pr.compute_device_type = "CUDA"
pr.get_devices()
for d in pr.devices:
    d.use = d.type == "CUDA"
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"
sc.view_settings.exposure = .6
for v in sys.argv[2].split(","):
    loc, tgt, cam.lens, res = VIEWS[v]
    co.location = loc
    co.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.filepath = sys.argv[1].replace(".png", f"_{v}.png")
    bpy.ops.render.render(write_still=True)
