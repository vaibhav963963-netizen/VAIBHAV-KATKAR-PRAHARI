"""Puts the guardian's meshes on a joint hierarchy, mirrors the left limbs and applies a pose."""
import math
import bpy
from mathutils import Vector, Euler


def assemble(k):
    sc = bpy.context.scene
    emp = {}
    for j, (p, par) in k.joints.items():
        e = bpy.data.objects.new(j, None)
        sc.collection.objects.link(e)
        emp[j] = e
        if par:
            e.parent = emp[par]
            e.location = p - k.joints[par][0]
        else:
            e.location = p
    for j, obs in k.parts.items():
        for o in obs:
            o.parent = emp[j]
            o.location = -k.joints[j][0]
    return emp


def mirror(k, emp):
    sc = bpy.context.scene

    def clone(o, par):
        c = o.copy()
        sc.collection.objects.link(c)
        c.parent = par
        if o.name in k.joints:
            emp[o.name + "_R"] = c
        for ch in list(o.children):
            clone(ch, c)

    for j in [j for j in list(emp) if j in ("thighL", "clavL") or j.startswith("slab")]:
        m = bpy.data.objects.new("mir_" + j, None)
        sc.collection.objects.link(m)
        m.parent = emp[j].parent
        m.scale = (-1, 1, 1)
        m.location = (-2 * k.joints[k.joints[j][1]][0].x, 0, 0)
        clone(emp[j], m)


def stand(emp, opened=True):
    def both(j):
        return [emp[n] for n in (j, j + "_R") if n in emp]

    def rot(j, x=0, y=0, z=0):
        for o in both(j):
            o.rotation_euler = Euler((math.radians(x), math.radians(y), math.radians(z)))

    def mov(j, x=0, y=0, z=0):
        for o in both(j):
            o.location = o.location + Vector((x, y, z))

    rot("thighL", 0, -4, 0), rot("shinL", 0, 1, 0), rot("footL", 0, 3, 0)
    rot("upperL", 4, -9, 0), rot("foreL", -14, 2, 0)
    for i in range(4):
        for j in range(3):
            rot(f"f{i}{j}L", 0, (14, 20, 14)[j] + i * 3, 0)
    if opened:
        for i, (dx, dz) in enumerate(((.36, 1.15), (1.0, .66), (1.6, .15))):
            mov(f"slab{i}L", dx, 0, dz)
            rot(f"slab{i}L", 0, 2 + i * 3, 0)
        mov("pauldronA", .03, 0, .05), mov("pauldronC", 0, 0, -.04)
