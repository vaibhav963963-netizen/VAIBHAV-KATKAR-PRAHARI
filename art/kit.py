"""Hard-surface modelling kit. Everything in the site's 3D world is built with these functions, no bought or downloaded models."""
import math
import bpy
import bmesh
from mathutils import Matrix, Vector

# name: base colour (linear), roughness, metalness
MATS = {
    "armour": ((0.072, 0.082, 0.090), 0.44, 0.45),   # blue-grey painted steel, the main skin
    "bone": ((0.270, 0.245, 0.205), 0.55, 0.10),       # warm ceramic panels
    "crimson": ((0.150, 0.018, 0.016), 0.42, 0.15),  # restrained accent paint
    "frame": ((0.030, 0.032, 0.035), 0.58, 0.75),    # cast structure under the skin
    "steel": ((0.46, 0.46, 0.45), 0.26, 1.0),        # machined rods and races
    "steel_dark": ((0.10, 0.10, 0.10), 0.36, 0.85),
    "brass": ((0.40, 0.255, 0.095), 0.34, 1.0),      # bearings
    "rubber": ((0.014, 0.014, 0.015), 0.82, 0.0),
    "glow": ((1.0, 0.62, 0.27), 0.5, 0.0),           # warm lamp, the only light source on the machine
    "lens": ((1.0, 0.86, 0.68), 0.3, 0.0),
}


def mat(name):
    m = bpy.data.materials.get(name)
    if m:
        return m
    col, rough, metal = MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*col, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if name in ("glow", "lens"):
        b.inputs["Emission Color"].default_value = (*col, 1)
        b.inputs["Emission Strength"].default_value = 7
    return m


class Kit:
    """Collects finished meshes under named joints."""

    def __init__(self):
        self.parts = {}   # joint -> [objects]
        self.joints = {}  # joint -> (pivot, parent)
        self.cur = None
        self.tools = []   # boolean cutters

    def joint(self, name, pivot, parent=None):
        self.joints[name] = (Vector(pivot), parent)
        self.parts.setdefault(name, [])
        self.cur = name
        return name

    def use(self, name):
        self.cur = name

    def add(self, bm, material, bevel=0.012, seg=2, solid=0.0, angle=32, cutters=(), smooth=38, M=None, free=False):
        """bmesh -> finished object: solidify, boolean, bevel, weighted normals."""
        if M is not None:
            bm.transform(M)
            if M.to_3x3().determinant() < 0:
                bmesh.ops.reverse_faces(bm, faces=bm.faces)
        if bevel < .0165:
            seg = 1   # weighted normals make one segment read as round at this size
        me = bpy.data.meshes.new(material)
        bm.to_mesh(me)
        bm.free()
        ob = bpy.data.objects.new(material, me)
        bpy.context.scene.collection.objects.link(ob)
        if solid:
            m = ob.modifiers.new("s", "SOLIDIFY"); m.thickness = solid; m.offset = -1; m.use_even_offset = True
        for c in cutters:
            m = ob.modifiers.new("b", "BOOLEAN"); m.operation = "DIFFERENCE"; m.object = c; m.solver = "EXACT"
        if bevel:
            m = ob.modifiers.new("v", "BEVEL"); m.width = bevel; m.segments = seg; m.limit_method = "ANGLE"
            m.angle_limit = math.radians(angle); m.use_clamp_overlap = True; m.material = 1
            me.materials.append(mat(material)); me.materials.append(mat(material))
        dg = bpy.context.evaluated_depsgraph_get()
        out = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
        ob.modifiers.clear(); ob.data = out
        at = out.attributes.new("wear", "FLOAT", "FACE")
        for p in out.polygons:
            at.data[p.index].value = 1.0 if p.material_index == 1 else 0.0
            p.use_smooth = True; p.material_index = 0
        out.set_sharp_from_angle(angle=math.radians(smooth))
        if bevel:
            w = ob.modifiers.new("n", "WEIGHTED_NORMAL"); w.mode = "FACE_AREA"; w.weight = 100; w.keep_sharp = True
            dg = bpy.context.evaluated_depsgraph_get()
            ob.data = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); ob.modifiers.clear()
        ob.data.materials.clear(); ob.data.materials.append(mat(material)); ob["m"] = material
        (self.tools if free else self.parts[self.cur]).append(ob)
        return ob

    def clean(self):
        for o in self.tools:
            bpy.data.objects.remove(o)
        self.tools = []


# ---------- raw shapes (bmesh) ----------
def sec(z, hf, hb, yf, yb, c=0.1, cx=0.0):
    """Eight-sided cross section. hf/hb half width at the front (-Y) and back, yf < yb."""
    return [(cx - hf + c, yf, z), (cx + hf - c, yf, z), (cx + hf, yf + c, z), (cx + hb, yb - c, z),
            (cx + hb - c, yb, z), (cx - hb + c, yb, z), (cx - hb, yb - c, z), (cx - hf, yf + c, z)]


def loft(sections, cap=True):
    bm = bmesh.new()
    rings = [[bm.verts.new(p) for p in s] for s in sections]
    n = len(rings[0])
    for a, b in zip(rings, rings[1:]):
        for i in range(n):
            bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    if cap:
        bm.faces.new(list(reversed(rings[0]))); bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if not cap and signed(bm) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    return bm


def signed(bm):
    c = sum((v.co for v in bm.verts), Vector()) / len(bm.verts)
    return sum((f.calc_center_median() - c).dot(f.normal) * f.calc_area() for f in bm.faces)


def grow(sections, k, dz=0.0):
    """Scale cross sections about their own centre (used for the frame inside a shell)."""
    out = []
    for s in sections:
        cx = sum(p[0] for p in s) / len(s); cy = sum(p[1] for p in s) / len(s)
        out.append([(cx + (p[0] - cx) * k, cy + (p[1] - cy) * k, p[2] + dz) for p in s])
    return out


def prism(outline, depth, crown=0.0):
    """2D outline in XZ, extruded along Y from 0 (front) to depth."""
    bm = bmesh.new()
    f = [bm.verts.new((x, 0, z)) for x, z in outline]
    b = [bm.verts.new((x, depth, z)) for x, z in outline]
    n = len(outline)
    front = bm.faces.new(f); bm.faces.new(list(reversed(b)))
    for i in range(n):
        bm.faces.new((f[(i + 1) % n], f[i], b[i], b[(i + 1) % n]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if crown:
        r = bmesh.ops.inset_individual(bm, faces=[front], thickness=crown, depth=0)
        for v in front.verts:
            v.co.y -= crown * 0.45
        if crown >= .028:   # pressed panel inside the raised one
            bmesh.ops.inset_individual(bm, faces=[front], thickness=crown * .8, depth=0, use_even_offset=True)
            bmesh.ops.inset_individual(bm, faces=[front], thickness=.012, depth=-.014, use_even_offset=True)
    return bm


def box(cx, cy, cz, sx, sy, sz):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bm.transform(Matrix.Translation((cx, cy, cz)) @ Matrix.Diagonal((sx, sy, sz, 1)))
    return bm


def lathe(profile, seg=32):
    """profile: (radius, height) pairs, spun round Z."""
    bm = bmesh.new()
    rings = []
    for r, h in profile:
        if r < 1e-5:
            rings.append([bm.verts.new((0, 0, h))])
        else:
            rings.append([bm.verts.new((r * math.cos(2 * math.pi * i / seg), r * math.sin(2 * math.pi * i / seg), h)) for i in range(seg)])
    for a, b in zip(rings, rings[1:]):
        for i in range(seg):
            j = (i + 1) % seg
            if len(a) == 1 and len(b) == 1: continue
            if len(a) == 1: bm.faces.new((a[0], b[j], b[i]))
            elif len(b) == 1: bm.faces.new((a[i], a[j], b[0]))
            else: bm.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def aim(p, d, up=(0, 0, 1)):
    """Matrix that puts local Z along d at point p."""
    d = Vector(d).normalized()
    return Matrix.Translation(Vector(p)) @ d.to_track_quat("Z", "Y").to_matrix().to_4x4()


def cut(bm, co, no, gap):
    """Keep the +normal side of a plane, stopping gap/2 short of it."""
    no = Vector(no).normalized(); co = Vector(co) + no * gap / 2
    g = bm.verts[:] + bm.edges[:] + bm.faces[:]
    bmesh.ops.bisect_plane(bm, geom=g, plane_co=co, plane_no=no, clear_inner=True, dist=1e-5)
    return bm


def recess(bm, min_area, border=0.045, lip=0.012, depth=0.014, pick=None):
    """Sunken panel on every big enough quad, the way pressed armour is stiffened."""
    fs = [f for f in bm.faces if f.calc_area() > min_area and len(f.verts) >= 4 and (pick is None or pick(f))]
    fs = [f for f in fs if min(e.calc_length() for e in f.edges) > border * 2.6]
    if fs:
        riv = []
        bmesh.ops.inset_individual(bm, faces=fs, thickness=border, depth=0, use_even_offset=True)
        for f in fs:
            c = f.calc_center_median()
            riv += [(v.co + (v.co - c).normalized() * border * .42, f.normal.copy()) for v in f.verts]
            for e in f.edges:
                if e.calc_length() > .42:
                    m = (e.verts[0].co + e.verts[1].co) / 2
                    riv.append((m + (m - c).normalized() * border * .42, f.normal.copy()))
        bmesh.ops.inset_individual(bm, faces=fs, thickness=lip, depth=-depth, use_even_offset=True)
        return riv
    return []


# ---------- composite parts ----------
def shell(k, sections, planes, material, gap=0.028, thick=0.045, bevel=0.012, panel=0.0, keep=None, cutters=(), mats=None, M=None):
    """Cut a hull into armour plates along planes, so every seam lines up with its neighbour."""
    n = len(planes)
    out = []
    for mask in range(1 << n):
        bm = loft(sections, cap=False)
        for i, (co, no) in enumerate(planes):
            s = 1 if mask >> i & 1 else -1
            cut(bm, co, Vector(no) * s, gap)
            if not bm.faces: break
        if len(bm.faces) < 1:
            bm.free(); continue
        c = sum((f.calc_center_median() * f.calc_area() for f in bm.faces), Vector()) / max(1e-9, sum(f.calc_area() for f in bm.faces))
        if keep and not keep(mask, c):
            bm.free(); continue
        riv = recess(bm, panel) if panel else []
        m = mats(mask, c) if mats else material
        out.append((mask, k.add(bm, m, bevel=bevel, solid=thick, cutters=cutters, M=M)))
        for q, d in riv:
            bolts(k, [q], d, .011, m)
    return out


def disc(k, p, axis, r, w, rim="steel", core="brass", seg=36, hub=0.42, bolts=8):
    """Bearing cap: machined rim, recessed web, bolts and a brass hub. w is half width, capped at both ends."""
    M = aim(p, axis)
    h = w
    k.add(lathe([(0, -h), (r * .97, -h), (r, -h + .02), (r, h - .03), (r * .95, h), (r * .80, h), (r * .76, h - .035), (r * hub * 1.15, h - .035), (r * hub * 1.1, h - .01), (0, h - .01)], seg), "frame", bevel=0, M=M)
    k.add(lathe([(r * .80, h - .004), (r * .83, h + .014), (r * .92, h + .014), (r * .95, h - .004)], seg), rim, bevel=0, M=M)
    k.add(lathe([(r * hub, h - .02), (r * hub, h + .03), (r * hub * .82, h + .045), (r * hub * .45, h + .045), (r * hub * .38, h + .02), (0, h + .02)], 24), core, bevel=0, M=M)
    for i in range(bolts):
        a = 2 * math.pi * i / bolts
        k.add(lathe([(0.022, 0), (0.022, .02), (.016, .027), (0, .027)], 6), "steel", bevel=0, M=M @ Matrix.Translation((r * .62 * math.cos(a), r * .62 * math.sin(a), h - .036)))


def piston(k, a, b, r=0.05, split=0.55, sleeve="frame", rod="steel"):
    a, b = Vector(a), Vector(b); L = (b - a).length
    M = aim(a, b - a)
    s = L * split
    k.add(lathe([(0, 0), (r * .8, 0), (r, .02), (r, s - .06), (r * 1.22, s - .055), (r * 1.22, s - .01), (r * 1.05, s), (r * .6, s)], 18), sleeve, bevel=0, M=M)
    k.add(lathe([(r * .55, s - .01), (r * .55, L - .04), (r * .9, L - .035), (r * .9, L), (0, L)], 14), rod, bevel=0, M=M)
    for p in (a, b):
        k.add(lathe([(0, -r * 1.3), (r * 1.05, -r * 1.3), (r * 1.2, -r), (r * 1.2, r), (r * 1.05, r * 1.3), (0, r * 1.3)], 16), "brass", bevel=0, M=aim(p, (1, 0, 0)))


def hose(k, pts, r=0.03, material="rubber", seg=10, n=14, ribs=True):
    """Ribbed hose through control points (Catmull-Rom)."""
    P = [Vector(p) for p in pts]; P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]
    path = []
    for i in range(1, len(P) - 2):
        for j in range(n):
            t = j / n; a, b, c, d = P[i - 1:i + 3]
            path.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    path.append(P[-2])
    bm = bmesh.new(); rings = []
    nrm = Vector((1, .3, .2)).normalized()
    for i, p in enumerate(path):
        t = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        nrm = (nrm - t * nrm.dot(t)).normalized(); bi = t.cross(nrm)
        rr = r * (1.0 if not ribs or i % 2 else 0.82)
        rings.append([bm.verts.new(p + (nrm * math.cos(2 * math.pi * s / seg) + bi * math.sin(2 * math.pi * s / seg)) * rr) for s in range(seg)])
    for a, b in zip(rings, rings[1:]):
        for s in range(seg): bm.faces.new((a[s], a[(s + 1) % seg], b[(s + 1) % seg], b[s]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    k.add(bm, material, bevel=0, smooth=80)
    for p, d in ((path[0], path[1] - path[0]), (path[-1], path[-2] - path[-1])):
        k.add(lathe([(0, -.02), (r * 1.45, -.02), (r * 1.45, .05), (r * 1.1, .06), (0, .06)], 12), "steel", bevel=0, M=aim(p, d))


def bolts(k, pts, d, r=0.02, material="steel"):
    for p in pts:
        k.add(lathe([(r, -.004), (r, r * .7), (r * .75, r), (0, r)], 6), material, bevel=0, M=aim(p, d))


def slats(k, c, size, n, axis="z", tilt=0.5, material="frame", M=None):
    """Louvre block: n angled blades inside a box volume."""
    cx, cy, cz = c; sx, sy, sz = size
    for i in range(n):
        t = (i + .5) / n - .5
        if axis == "z": bm = box(0, 0, 0, sx, sy, sz / n * .42); off = Vector((cx, cy, cz + t * sz)); R = Matrix.Rotation(tilt, 4, "X")
        else: bm = box(0, 0, 0, sx / n * .42, sy, sz); off = Vector((cx + t * sx, cy, cz)); R = Matrix.Rotation(tilt, 4, "Z")
        T = Matrix.Translation(off) @ R
        k.add(bm, material, bevel=.004, seg=1, M=(M @ T) if M is not None else T)
