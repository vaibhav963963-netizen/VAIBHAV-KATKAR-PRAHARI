"""PRAHARI, the gatekeeper. 10 units tall at rest, faces -Y, modelled in world space and then split into joints.
Left side limbs only: the right side is the same mesh mirrored at load time."""
import math
from mathutils import Matrix, Vector
from kit import *

V = Vector
rad = math.radians
T = Matrix.Translation


def R(a, ax):
    return Matrix.Rotation(rad(a), 4, ax)


def about(p, m):
    return T(p) @ m @ T(-V(p))


def side_plate(x, outline, depth, crown=0.0):
    """Prism whose outline is read as (y, z) and whose front looks along +X, front face at x."""
    return prism(outline, depth, crown), T((x, 0, 0)) @ R(90, "Z")


def nozzle(k, p, r):
    """Jet outlet, opening downwards."""
    k.add(lathe([(0, .34), (r * .8, .34), (r, .28), (r, .10), (r * .86, .04), (r * .98, -.16), (r * .88, -.17), (r * .74, .02), (r * .50, .14), (0, .14)], 28), "steel_dark", bevel=0, M=T(p))
    for i in range(10):
        a = 2 * math.pi * i / 10
        k.add(box(r * .97, 0, -.05, .02, .03, .20), "steel", bevel=0, M=T(p) @ R(math.degrees(a), "Z"))


def head(k):
    """The head is a doorway: a lintel, two jambs, and a light inside."""
    k.joint("head", (0, 0.08, 8.82), "chest")
    S = [sec(8.96, .16, .20, -.30, .24, .06), sec(9.12, .24, .30, -.38, .36, .10), sec(9.40, .30, .36, -.40, .46, .12),
         sec(9.64, .30, .36, -.34, .50, .12), sec(9.86, .22, .28, -.16, .44, .10), sec(9.94, .12, .18, 0, .34, .06)]
    k.add(loft(grow(S, .90)), "frame", bevel=.02)
    shell(k, S, [((0, -.10, 9.3), (0, 1, 0)), ((0, 0, 9.46), (0, .25, 1)), ((0, 0, 0), (1, 0, 0))], "armour", gap=.022, thick=.045, bevel=.010, panel=.05,
          keep=lambda m, c: m & 1 or c.z > 9.6)
    # lintel
    k.add(prism([(-.44, 9.50), (-.12, 9.455), (0, 9.44), (.12, 9.455), (.44, 9.50), (.47, 9.60), (.40, 9.745), (.16, 9.80), (-.16, 9.80), (-.40, 9.745), (-.47, 9.60)], .62, .035), "armour", bevel=.016,
          M=T((0, -.60, 0)) @ about((0, 0, 9.6), R(-5, "X")))
    k.add(prism([(-.30, 9.60), (.30, 9.60), (.25, 9.69), (-.25, 9.69)], .05, .01), "frame", bevel=.008, M=T((0, -.635, 0)) @ about((0, 0, 9.6), R(-5, "X")))
    for x in (-.18, -.09, 0, .09, .18):
        k.add(box(x, -.645, 9.65, .05, .03, .045), "armour", bevel=.006)
    # keels over the skull
    for x, h, c in ((0, .16, "bone"), (.17, .10, "armour"), (-.17, .10, "armour")):
        bm, M = side_plate(x + .03, [(-.50, 9.76), (-.30, 9.84 + h * .5), (.10, 9.90 + h), (.50, 9.80 + h * .7), (.60, 9.56), (.46, 9.62), (.30, 9.84), (-.10, 9.86)], .06)
        k.add(bm, c, bevel=.012, M=M)
    for s in (-1, 1):
        n = "RL"[s > 0]
        k.use("head")
        disc(k, (s * .34, .14, 9.40), (s, 0, 0), .16, .07, bolts=6, seg=28)
        # eyes sit proud of the mask so they read from below
        eye = [(s * .040, 9.332), (s * .262, 9.366), (s * .262, 9.432), (s * .040, 9.392)][::s]
        k.add(prism([(s * .030, 9.320), (s * .280, 9.356), (s * .280, 9.450), (s * .030, 9.408)][::s], .05), "frame", bevel=0, M=T((0, -.470, 0)))
        k.add(prism(eye, .03), "lens", bevel=0, M=T((0, -.484, 0)))
        # lids wait inside the lintel and slide down over the eyes
        k.joint("lid" + n, (s * .15, -.49, 9.50), "head")
        k.add(prism([(s * .028, 9.438), (s * .282, 9.474), (s * .282, 9.560), (s * .028, 9.540)][::s], .012), "steel_dark", bevel=0, M=T((0, -.500, 0)))
        # brows
        k.joint("brow" + n, (s * .17, -.60, 9.47), "head")
        k.add(prism([(s * .030, 9.418), (s * .30, 9.470), (s * .335, 9.535), (s * .20, 9.520), (s * .030, 9.474)][::s], .13, .012), "steel", bevel=.008, M=T((0, -.668, 0)) @ about((0, 0, 9.5), R(-5, "X")))
        # cheeks
        k.joint("jamb" + n, (s * .32, -.20, 9.2), "head")
        k.add(loft([sec(8.94, .05, .06, -.50, -.10, .02, s * .235), sec(9.10, .07, .075, -.555, -.06, .025, s * .275), sec(9.36, .075, .08, -.565, 0, .025, s * .335), sec(9.52, .07, .08, -.54, 0, .025, s * .355)]), "armour", bevel=.012)
        k.add(box(s * .415, -.30, 9.28, .03, .26, .22), "bone", bevel=.010)
        bolts(k, [(s * .43, -.39, 9.35), (s * .43, -.21, 9.35), (s * .43, -.39, 9.21), (s * .43, -.21, 9.21)], (s, 0, 0), .014)
        for j in range(3):
            k.add(box(s * (.262 + j * .018), -.572, 9.14 + j * .075, .045, .012, .030), "frame", bevel=0)
    k.use("head")
    slats(k, (0, .475, 9.32), (.34, .05, .34), 6, tilt=-.6)
    # the mask, its own joint
    k.joint("faceplate", (0, -.42, 9.2), "head")
    for s in (-1, 1):
        k.add(loft([[(0, -.50, 8.90), (s * .13, -.45, 8.95), (s * .13, -.38, 8.95), (0, -.40, 8.90)], [(0, -.545, 9.06), (s * .20, -.465, 9.06), (s * .20, -.39, 9.06), (0, -.43, 9.06)],
                    [(0, -.530, 9.300), (s * .250, -.46, 9.335), (s * .250, -.39, 9.335), (0, -.42, 9.300)]]), "steel", bevel=.010)
        for i in range(4):
            x = .055 + i * .040
            k.add(box(s * x, -.530 + x * .34, 9.14, .013, .035, .19 - i * .03), "frame", bevel=.003, seg=1)
    k.add(box(0, -.515, 9.36, .05, .06, .12), "steel", bevel=.010)


def neck(k):
    k.use("chest")
    k.add(lathe([(.19, 8.45)] + [(.20 if i % 2 else .165, 8.48 + i * .035) for i in range(14)] + [(.18, 9.02)], 28), "rubber", bevel=0, smooth=50)
    for s in (-1, 1):
        piston(k, (s * .30, -.16, 8.48), (s * .17, -.12, 9.02), .035)
        hose(k, [(s * .30, .34, 8.55), (s * .33, .42, 8.82), (s * .22, .34, 9.06)], .032)
        hose(k, [(s * .16, .42, 8.50), (s * .17, .50, 8.80), (s * .12, .40, 9.04)], .026)
    G = [sec(8.50, .62, .66, -.50, .52, .20), sec(8.66, .52, .58, -.46, .50, .18), sec(8.86, .46, .52, -.44, .46, .15)]
    shell(k, G, [((0, -.12, 8.6), (0, 1, 0)), ((0, 0, 0), (1, 0, 0))], "armour", gap=.06, thick=.05, bevel=.012)


def chest(k):
    k.joint("chest", (0, .08, 6.35), "waist")
    S = [sec(6.30, .56, .58, -.46, .44, .14), sec(6.85, .86, .84, -.78, .58, .20), sec(7.45, 1.22, 1.12, -1.02, .70, .26),
         sec(8.05, 1.36, 1.20, -.94, .74, .28), sec(8.42, 1.12, 1.02, -.58, .66, .22), sec(8.58, .66, .70, -.34, .52, .16)]
    core_cut = k.add(box(0, -.95, 7.42, .40, .72, 1.35), "frame", bevel=0, free=True)
    k.add(loft(grow(S, .90)), "frame", bevel=.03, cutters=[core_cut])
    # the lantern: a column of lamps behind a shutter, where another machine would have a round reactor
    for i in range(9):
        z = 6.86 + i * .14
        k.add(box(0, -.66, z, .22, .04, .075), "glow", bevel=.008, seg=1)
        k.add(box(0, -.72, z + .07, .36, .20, .018), "steel", bevel=.004, seg=1)
    for s in (-1, 1):
        k.add(box(s * .165, -.74, 7.42, .035, .30, 1.28), "brass", bevel=.008)
    sx = .235
    for s in (-1, 1):
        k.use("chest")
        planes = [((s * sx, 0, 0), (s, 0, 0)), ((0, -.30, 0), (0, 1, .04)), ((0, 0, 7.18), (0, .30, 1)), ((s * .90, 0, 7.3), (s, 0, .34))]
        is_pec = lambda m: (m & 1) and not (m & 2) and (m & 4) and not (m & 8)
        shell(k, S, planes, "armour", gap=.03, thick=.055, bevel=.014, panel=.10, keep=lambda m, c: (m & 1) and not is_pec(m))
        # the breast plate swings on an outside hinge
        k.joint("pec" + "RL"[s > 0], (s * 1.18, -.62, 7.7), "chest")
        shell(k, S, planes, "armour", gap=.03, thick=.075, bevel=.018, panel=.18, keep=lambda m, c: is_pec(m))
        k.use("chest")
        # lower ribs: louvres, hoses, pistons
        slats(k, (s * .56, -.78, 6.86), (.40, .10, .34), 6, tilt=.75)
        hose(k, [(s * .34, -.62, 6.60), (s * .42, -.66, 6.28), (s * .36, -.46, 5.98)], .045)
        hose(k, [(s * .52, -.50, 6.58), (s * .62, -.50, 6.22), (s * .52, -.34, 5.90)], .038)
        piston(k, (s * .66, -.10, 6.62), (s * .52, -.06, 5.72), .06)
        # shoulder root
        k.add(loft([sec(7.66, .34, .34, -.42, .44, .12, s * 1.36), sec(8.02, .40, .40, -.50, .52, .14, s * 1.40), sec(8.34, .32, .32, -.40, .42, .12, s * 1.34)]), "frame", bevel=.025)
        k.add(lathe([(0, 0), (.30, 0), (.34, .03), (.34, .16), (.40, .18), (.40, .30), (.30, .34), (.30, .42), (0, .42)], 36), "steel", bevel=0, M=aim((s * 1.46, .05, 8.02), (s, 0, 0)))
        # collar bone plate
        k.add(prism([(s * .40, 8.46), (s * 1.16, 8.22), (s * 1.30, 8.44), (s * 1.02, 8.62), (s * .52, 8.72)][::s], .16, .03), "bone", bevel=.018,
              M=T((0, -.76, 0)) @ about((0, 0, 8.5), R(-24, "X")))
    # sternum shutter: one long keel with a slit, so the lantern shows as a single line of light
    k.joint("sternum", (0, -1.05, 7.5), "chest")
    SM = T((0, -1.08, 0)) @ about((0, 0, 7.45), R(3, "X"))
    slit = k.add(box(0, -1.1, 7.50, .030, .8, .98), "frame", bevel=0, free=True)
    k.add(prism([(0, 6.66), (.15, 6.86), (.215, 7.46), (.20, 8.06), (.10, 8.24), (-.10, 8.24), (-.20, 8.06), (-.215, 7.46), (-.15, 6.86)], .10, .05), "armour", bevel=.014, cutters=[slit], M=SM)
    for s in (-1, 1):
        k.add(box(s * .034, -1.135, 7.50, .022, .05, 1.06), "brass", bevel=.005)
        bolts(k, [(s * .12, -1.115, 8.04), (s * .13, -1.125, 7.46), (s * .09, -1.10, 6.94)], (0, -1, 0), .018)
    # back
    k.use("chest")
    for s in (-1, 1):
        nozzle(k, (s * .30, .74, 6.42), .21)
    k.add(loft([sec(6.5, .26, .24, .40, .80, .06), sec(7.2, .40, .36, .48, .94, .08), sec(8.1, .46, .40, .52, .96, .08), sec(8.5, .36, .30, .42, .88, .07)]), "armour", bevel=.02)
    for i in range(6):
        k.add(box(0, .93, 6.85 + i * .27, .22, .12, .14), "frame", bevel=.02)
    for s in (-1, 1):
        for z in (6.95, 7.95):
            k.add(box(s * .62, .84, z, 1.0, .24, .20), "frame", bevel=.025)
            bolts(k, [(s * (.3 + j * .16), .965, z) for j in range(5)], (0, 1, 0), .022)


def waist(k):
    k.joint("waist", (0, .05, 5.50), "pelvis")
    k.add(lathe([(.30, 5.30)] + [(.31 if i % 2 else .26, 5.36 + i * .06) for i in range(18)] + [(.30, 6.5)], 28), "rubber", bevel=0, smooth=50)
    for z, w, yf in ((5.56, .44, -.44), (5.80, .42, -.44), (6.04, .45, -.48)):
        S = [sec(z, w * .86, w * .8, yf + .03, .40, .12), sec(z + .06, w, w * .95, yf, .42, .14), sec(z + .17, w * .98, w * .95, yf + .01, .42, .14), sec(z + .205, w * .84, w * .8, yf + .05, .38, .12)]
        shell(k, S, [((0, -.06, z), (0, 1, 0))], "armour", gap=.22, thick=.05, bevel=.012)
        k.add(prism([(0, z - .05), (.10, z + .03), (.10, z + .16), (0, z + .20), (-.10, z + .16), (-.10, z + .03)], .07, .02), "armour", bevel=.010, M=T((0, yf - .055, 0)))
        for s in (-1, 1):
            k.add(box(s * (w * .90), .02, z + .11, .09, .16, .09), "steel", bevel=.015)


def pelvis(k):
    k.joint("pelvis", (0, 0.02, 5.05), None)
    S = [sec(4.42, .16, .18, -.30, .26, .05), sec(4.72, .34, .36, -.44, .38, .10), sec(5.02, .56, .56, -.52, .48, .14), sec(5.30, .60, .58, -.50, .48, .14), sec(5.46, .46, .46, -.40, .40, .12)]
    k.add(loft(grow(S, .90)), "frame", bevel=.025)
    shell(k, S, [((0, 0, 5.06), (0, 0, 1)), ((0, 0, 0), (0, 1, 0)), ((0, 0, 0), (1, 0, 0))], "armour", gap=.028, thick=.05, bevel=.014, panel=.10)
    k.add(prism([(0, 4.22), (.13, 4.50), (.22, 5.02), (.15, 5.26), (-.15, 5.26), (-.22, 5.02), (-.13, 4.50)], .12, .05), "armour", bevel=.018, M=T((0, -.63, 0)))
    for s in (-1, 1):
        k.add(lathe([(0, 0), (.26, 0), (.30, .03), (.30, .20), (.24, .24), (.24, .32), (0, .32)], 32), "steel", bevel=0, M=aim((s * .46, .0, 4.98), (s, 0, 0)))
        # skirt plates hang from a hinge bar, front, side and back
        k.joint("skirt" + "RL"[s > 0], (s * .50, -.44, 5.28), "pelvis")
        k.add(prism([(s * .27, 5.30), (s * .70, 5.30), (s * .80, 4.86), (s * .66, 4.28), (s * .44, 4.14), (s * .33, 4.60)][::-s], .075, .05), "armour", bevel=.016,
              M=T((0, -.62, 0)) @ about((0, 0, 5.3), R(-7, "X")))
        k.add(lathe([(0, -.24), (.035, -.24), (.045, -.22), (.045, .22), (.035, .24), (0, .24)], 14), "steel", bevel=0, M=aim((s * .48, -.55, 5.30), (1, 0, 0)))
        k.use("pelvis")
        bm, M = side_plate(0, [(-.40, 5.34), (.40, 5.34), (.46, 4.86), (.26, 4.36), (-.26, 4.36), (-.46, 4.86)], .085, .055)
        k.add(bm, "armour", bevel=.016, M=T((s * 1.30, 0, 0)) @ about((0, 0, 5.3), R(s * -7, "Y")) @ (M if s > 0 else R(-90, "Z")))
        k.add(prism([(s * .12, 5.28), (s * .60, 5.28), (s * .66, 4.80), (s * .44, 4.40), (s * .20, 4.52)][::-s], .07), "armour", bevel=.016, M=T((0, .50, 0)))
        hx = s * .90
        pod = [sec(5.06, .34, .34, -.34, .34, .12, hx), sec(5.20, .37, .37, -.39, .39, .14, hx), sec(5.42, .34, .34, -.36, .36, .13, hx), sec(5.52, .22, .22, -.24, .24, .09, hx)]
        k.add(loft(grow(pod, .92)), "frame", bevel=.02)
        shell(k, pod, [((hx, 0, 0), (0, 1, 0)), ((hx, 0, 0), (1, 0, 0))], "armour", gap=.024, thick=.04, bevel=.012)


def leg(k):
    x = .84
    k.joint("thighL", (x, 0, 4.98), "pelvis")
    S = [sec(4.98, .26, .28, -.34, .30, .10, x), sec(4.62, .35, .36, -.46, .40, .13, x + .02), sec(4.0, .36, .37, -.48, .44, .13, x + .03),
         sec(3.42, .29, .31, -.39, .38, .11, x + .03), sec(3.16, .25, .27, -.31, .31, .09, x + .03)][::-1]
    k.add(loft(grow(S, .84)), "frame", bevel=.02)
    shell(k, S, [((x, 0, 4.02), (.25, .55, 1)), ((x, .06, 4), (0, 1, .10)), ((x + .02, 0, 4), (1, 0, 0))], "armour", gap=.03, thick=.05, bevel=.014, panel=.13,
          mats=lambda m, c: "armour")
    bm, M = side_plate(x + .44, [(-.12, 4.55), (.12, 4.55), (.15, 4.2), (.07, 3.5), (-.07, 3.5), (-.15, 4.2)], .07, .02)
    k.add(bm, "crimson", bevel=.012, M=M)
    piston(k, (x - .12, .40, 4.3), (x - .10, .36, 3.0), .065)
    piston(k, (x + .16, .40, 4.3), (x + .16, .36, 3.0), .065)
    # knee
    kx = x + .03
    k.joint("shinL", (kx, .02, 3.0), "thighL")
    k.add(lathe([(0, -.36), (.27, -.36), (.30, -.33), (.30, -.20), (.24, -.18), (.24, .18), (.30, .20), (.30, .33), (.27, .36), (0, .36)], 40), "frame", bevel=0, M=aim((kx, .02, 3.0), (1, 0, 0)))
    disc(k, (kx + .33, .02, 3.0), (1, 0, 0), .26, .05)
    disc(k, (kx - .33, .02, 3.0), (-1, 0, 0), .26, .05)
    k.add(prism([(0, 3.46), (.15, 3.36), (.23, 3.05), (.19, 2.66), (0, 2.42), (-.19, 2.66), (-.23, 3.05), (-.15, 3.36)], .14, .05), "bone", bevel=.018,
          M=T((kx, -.50, 0)) @ about((0, 0, 2.9), R(8, "X")))
    for s in (-1, 1):
        k.add(box(kx + s * .20, -.24, 2.94, .08, .40, .16), "frame", bevel=.02)
    C = [sec(.64, .46, .46, -.56, .54, .16, kx + .02), sec(.92, .45, .45, -.55, .53, .16, kx + .02), sec(1.45, .37, .39, -.46, .48, .13, kx + .02),
         sec(2.15, .39, .42, -.49, .56, .14, kx), sec(2.55, .33, .35, -.42, .46, .12, kx), sec(2.80, .25, .26, -.30, .30, .09, kx)]
    k.add(loft(grow(C, .84)), "frame", bevel=.02)
    shell(k, C, [((kx, 0, 1.24), (0, -.45, 1)), ((kx, .05, 2), (0, 1, 0)), ((kx + .02, 0, 2), (1, 0, 0))], "armour", gap=.032, thick=.06, bevel=.016, panel=.15)
    # fluted front, like a column
    k.add(prism([(-.13, .80), (.13, .80), (.10, 1.4), (.14, 2.3), (.06, 2.48), (-.06, 2.48), (-.14, 2.3), (-.10, 1.4)], .10, .03), "armour", bevel=.014, M=T((kx + .01, -.585, 0)))
    for i in (-1, 0, 1):
        k.add(box(kx + .01 + i * .055, -.600, 1.72, .018, .04, .95), "frame", bevel=.004, seg=1)
    for s in (-1, 1):
        slats(k, (kx + .02 + s * .42, .06, 1.02), (.06, .42, .26), 5, tilt=0)
        piston(k, (kx + s * .16, .50, 2.2), (kx + s * .16, .42, .62), .055)
    nozzle(k, (kx, .66, 1.10), .17)
    # foot
    k.joint("footL", (kx + .02, .04, .50), "shinL")
    fx = kx + .03
    k.add(lathe([(0, -.30), (.22, -.30), (.25, -.27), (.25, .27), (.22, .30), (0, .30)], 32), "steel", bevel=0, M=aim((fx, .04, .50), (1, 0, 0)))

    def fsec(y, hw, zt, zb=0.0, c=.07):
        return [(fx - hw, y, zb), (fx + hw, y, zb), (fx + hw, y, zt - c), (fx + hw - c, y, zt), (fx - hw + c, y, zt), (fx - hw, y, zt - c)]
    F = [fsec(.74, .24, .26), fsec(.50, .36, .50, 0, .10), fsec(.10, .41, .56, 0, .12), fsec(-.40, .43, .46, 0, .12), fsec(-.50, .425, .43, 0, .115)]
    N = [fsec(-.50, .425, .43, 0, .115), fsec(-.86, .40, .28, 0, .09), fsec(-1.10, .30, .12, 0, .05)]
    inner = lambda H, y0: [[(fx + (p[0] - fx) * .93, y0 + (p[1] - y0) * .96, p[2] * .9) for p in s] for s in H]
    k.add(loft(inner(F, 0)), "frame", bevel=.015)
    shell(k, F, [((0, .34, 0), (0, 1, .35)), ((0, 0, .13), (0, 0, 1))], "armour", gap=.034, thick=.05, bevel=.016, panel=.12,
          mats=lambda m, c: "armour" if m & 2 else "frame")
    for s in (-1, 1):
        bm, M = side_plate(fx + s * .46 + .035, [(-.30, .12), (.32, .12), (.22, .50), (-.10, .62), (-.26, .46)], .07, .02)
        k.add(bm, "armour", bevel=.014, M=M)
        disc(k, (fx + s * .39, -.50, .16), (s, 0, 0), .12, .04, bolts=0, seg=24)
    # the toe is its own joint, so the heel can lift and the foot can roll
    k.joint("toeL", (fx, -.50, .16), "footL")
    k.add(lathe([(0, -.36), (.13, -.36), (.15, -.33), (.15, .33), (.13, .36), (0, .36)], 24), "steel", bevel=0, M=aim((fx, -.50, .16), (1, 0, 0)))
    k.add(loft(inner(N, -.46)), "frame", bevel=.015)
    shell(k, N, [((0, -.545, 0), (0, -1, 0)), ((0, 0, .13), (0, 0, 1))], "armour", gap=.03, thick=.05, bevel=.016, panel=.12,
          keep=lambda m, c: m & 1, mats=lambda m, c: "armour" if m & 2 else "frame")
    for s in (-1, 1):
        k.add(box(fx + s * .14, -.90, .20, .035, .40, .22), "frame", bevel=.006)


def arm(k):
    x = 2.02
    k.joint("clavL", (1.50, .05, 8.02), "chest")
    k.add(lathe([(0, -.40), (.16, -.40), (.18, -.36), (.18, .36), (.16, .40), (0, .40)], 28), "steel", bevel=0, M=aim((x - .02, .05, 8.02), (0, 1, 0)))
    D = [sec(7.02, .34, .34, -.50, .56, .16, x + .24), sec(7.40, .46, .46, -.68, .74, .20, x + .18), sec(7.95, .54, .54, -.76, .84, .22, x + .10),
         sec(8.36, .50, .50, -.68, .76, .20, x), sec(8.64, .34, .34, -.44, .52, .14, x - .10)]
    P = [((1.66, 0, 0), (1, 0, 0)), ((x, 0, 8.02), (-.42, 0, 1)), ((x, 0, 7.52), (-.42, 0, 1)), ((0, .04, 0), (0, 1, 0))]
    k.joint("pauldronA", (x, .05, 8.02), "clavL")
    shell(k, D, P, "armour", gap=.034, thick=.07, bevel=.02, panel=.20, keep=lambda m, c: (m & 1) and (m & 2) and (m & 4))
    k.add(loft([sec(8.60, .36, .36, -.46, .54, .14, x - .10), sec(8.67, .32, .32, -.40, .48, .12, x - .10)]), "armour", bevel=.012)
    k.joint("pauldronB", (x, .05, 8.02), "clavL")
    shell(k, D, P, "armour", gap=.034, thick=.06, bevel=.018, panel=.14, keep=lambda m, c: (m & 1) and not (m & 2) and (m & 4))
    k.joint("pauldronC", (x, .05, 8.02), "clavL")
    shell(k, D, P, "crimson", gap=.034, thick=.05, bevel=.016, panel=.14, keep=lambda m, c: (m & 1) and not (m & 2) and not (m & 4))

    k.joint("upperL", (x, .05, 8.02), "clavL")
    k.add(lathe([(0, -.34), (.12, -.32), (.24, -.24), (.32, -.12), (.34, 0), (.32, .12), (.24, .24), (.12, .32), (0, .34)], 32), "frame", bevel=0, smooth=60, M=T((x, .05, 8.02)))
    U = [sec(6.46, .22, .22, -.24, .34, .08, x), sec(6.75, .27, .27, -.32, .42, .10, x), sec(7.30, .28, .28, -.33, .43, .10, x), sec(7.78, .22, .22, -.24, .34, .08, x)]
    k.add(loft(grow(U, .82)), "frame", bevel=.02)
    shell(k, U, [((x, 0, 7.02), (.4, .2, 1)), ((x, .05, 7), (0, 1, 0))], "armour", gap=.03, thick=.045, bevel=.013, panel=.09)
    piston(k, (x, -.36, 7.35), (x, -.34, 6.20), .06)
    piston(k, (x, .46, 7.35), (x, .40, 6.25), .06)
    hose(k, [(x - .28, .2, 7.2), (x - .36, .22, 6.8), (x - .34, .16, 6.4), (x - .30, .05, 6.05)], .036)
    hose(k, [(x - .28, .0, 7.2), (x - .38, .02, 6.8), (x - .36, .0, 6.4), (x - .30, -.08, 6.05)], .030)

    # elbow and gauntlet
    k.joint("foreL", (x, .05, 6.20), "upperL")
    k.add(lathe([(0, -.32), (.23, -.32), (.26, -.29), (.26, -.17), (.20, -.15), (.20, .15), (.26, .17), (.26, .29), (.23, .32), (0, .32)], 36), "frame", bevel=0, M=aim((x, .05, 6.20), (1, 0, 0)))
    disc(k, (x + .30, .05, 6.20), (1, 0, 0), .23, .045)
    disc(k, (x - .30, .05, 6.20), (-1, 0, 0), .23, .045)
    G = [sec(4.36, .27, .27, -.31, .37, .10, x), sec(4.75, .36, .36, -.44, .50, .13, x), sec(5.35, .42, .42, -.53, .60, .15, x), sec(5.80, .38, .38, -.47, .56, .14, x), sec(6.06, .26, .26, -.32, .40, .10, x)]
    slot = k.add(box(x + .40, .05, 5.15, .34, .26, .80), "frame", bevel=0, free=True)
    k.add(loft(grow(G, .80)), "frame", bevel=.02, cutters=[slot])
    for i in range(6):
        k.add(box(x + .245, .05, 4.86 + i * .115, .03, .18, .06), "glow", bevel=.006, seg=1)
    for i in range(7):
        k.add(box(x + .285, .05, 4.80 + i * .115, .07, .25, .016), "steel", bevel=.003, seg=1)
    q = [((x + .20, 0, 5.2), (1, 0, 0)), ((x, .05, 5.2), (0, 1, 0)), ((x, 0, 4.82), (0, -.55, 1))]
    two = lambda m, c: "armour"
    shell(k, G, q, "armour", gap=.03, thick=.055, bevel=.015, panel=.12, keep=lambda m, c: not (m & 1), mats=two)
    k.joint("gauntletF", (x + .30, -.45, 5.2), "foreL")
    shell(k, G, q, "armour", gap=.03, thick=.06, bevel=.016, panel=.10, keep=lambda m, c: (m & 1) and not (m & 2), mats=two)
    k.joint("gauntletB", (x + .30, .55, 5.2), "foreL")
    shell(k, G, q, "armour", gap=.03, thick=.06, bevel=.016, panel=.10, keep=lambda m, c: (m & 1) and (m & 2), mats=two)
    k.use("foreL")  # elbow guard
    bm, M = side_plate(x + .045, [(.35, 4.95), (.61, 5.15), (.75, 5.75), (.87, 6.62), (.65, 6.36), (.51, 6.02), (.39, 5.7)], .09)
    k.add(bm, "crimson", bevel=.018, M=M)
    for s in (-1, 1):
        bm, M = side_plate(x + s * .075 + .02, [(.41, 5.05), (.57, 5.2), (.65, 5.7), (.45, 5.75)], .04)
        k.add(bm, "frame", bevel=.008, M=M)

    # hand: palm faces the body
    k.joint("handL", (x, .04, 4.28), "foreL")
    k.add(lathe([(0, 4.16), (.18, 4.16), (.20, 4.18), (.20, 4.24), (.15, 4.26), (.15, 4.32), (.21, 4.34), (.21, 4.42), (0, 4.42)], 32), "steel", bevel=0, M=T((x, .04, 0)))
    hs = lambda z, hx, yf, yb, c=.04: sec(z, hx, hx, yf, yb, c, x)
    k.add(loft(grow([hs(3.60, .105, -.27, .33), hs(3.74, .13, -.30, .35), hs(4.02, .13, -.26, .32), hs(4.18, .10, -.15, .22)], .90)), "frame", bevel=.012)
    k.add(loft([sec(3.62, .06, .06, -.29, .35, .02, x + .12), sec(3.78, .07, .07, -.30, .36, .02, x + .14), sec(4.05, .06, .06, -.24, .30, .02, x + .13)]), "armour", bevel=.014)
    k.add(box(x - .12, .04, 3.86, .05, .40, .28), "rubber", bevel=.02)
    for i, (y, L) in enumerate(((-.215, .96), (-.055, 1.06), (.105, 1.0), (.26, .84))):
        prev, z = "handL", 3.62
        for j, seg in enumerate((.34, .25, .20)):
            seg *= L
            nm = f"f{i}{j}L"
            k.joint(nm, (x, y, z), prev)
            prev = nm
            w = .066 - j * .006
            k.add(lathe([(0, -w), (.062 - j * .006, -w), (.07 - j * .006, -w + .01), (.07 - j * .006, w - .01), (.062 - j * .006, w), (0, w)], 18), "steel", bevel=0, M=aim((x, y, z), (0, 1, 0)))
            k.add(box(x - .005, y, z - seg / 2, .085 - j * .01, w * 1.5, seg * .86), "frame", bevel=.012)
            if j < 2:
                secs = [sec(z - seg + .045, .03, .03, y - w * .78, y + w * .78, .012, x + .045), sec(z - seg * .5, .042, .042, y - w * 1.02, y + w * 1.02, .016, x + .05), sec(z - .05, .036, .036, y - w * .92, y + w * .92, .014, x + .052)]
            else:
                secs = [sec(z - seg, .018, .018, y - w * .5, y + w * .5, .008, x + .01), sec(z - seg * .6, .045, .045, y - w * .95, y + w * .95, .016, x + .03), sec(z - .05, .038, .038, y - w * .9, y + w * .9, .014, x + .045)]
            k.add(loft(secs), "armour", bevel=.008)
            z -= seg
    tp, d, prev = V((x - .05, -.27, 4.02)), V((-.10, -.62, -.78)).normalized(), "handL"
    for j, seg in enumerate((.26, .24, .20)):
        nm = f"t{j}L"
        k.joint(nm, tuple(tp), prev)
        prev = nm
        M, w = aim(tp, d), .075 - j * .007
        k.add(lathe([(0, -w), (.065, -w), (.072, -w + .01), (.072, w - .01), (.065, w), (0, w)], 18), "steel", bevel=0, M=aim(tp, d.cross(V((1, 0, 0)))))
        k.add(box(0, 0, seg / 2, w * 1.3, w * 1.5, seg * .86), "frame", bevel=.012, M=M)
        tip = j == 2
        k.add(loft([sec(.05, w * .95, w * .9, .0, .085, .018), sec(seg * .55, w * 1.05, w, .0, .10, .02), sec(seg - (0 if tip else .04), w * (.45 if tip else .8), w * .6, .0, .05 if tip else .075, .015)]), "armour", bevel=.008, M=M)
        tp = tp + d * seg


def slabs(k):
    """The gate it carries: three nested tower plates per side that lift and spread."""
    cx = .74
    for i in range(3):
        y = 1.06 + i * .20
        k.joint(f"slab{i}L", (cx, y, 7.4), "chest")
        w, zt, zb = .42 - i * .012, 9.46 - i * .10, 4.95 + i * .12
        out = [(cx - w, zt), (cx + w * .35, zt), (cx + w, zt - .50), (cx + w, zb + .62), (cx + w * .45, zb), (cx - w * .55, zb), (cx - w, zb + .42)]
        win = [k.add(box(cx, y + .05, zt - 1.0 - j * .26, w * 1.15, .5, .085), "frame", bevel=0, free=True) for j in range(3)]
        win.append(k.add(box(cx, y + .05, zb + 1.15, .10, .5, .95), "frame", bevel=0, free=True))
        k.add(prism(out, .10), "armour", bevel=.018, cutters=win, M=T((0, y, 0)))
        tw = w * .86
        for a, b, m in ((zt - .07, zt - .74, "bone" if i == 0 else "armour"), (zt - 1.78, zt - 2.62, "crimson" if i == 1 else "armour")):
            top = a > zt - .2
            skin = [(cx - tw, a), (cx + tw * .35, a), (cx + tw, a - .42), (cx + tw, b), (cx - tw, b)] if top else [(cx - tw, a), (cx + tw, a), (cx + tw, b), (cx - tw, b)]
            k.add(prism(skin, .05, .03), m, bevel=.012, M=T((0, y - .035, 0)))
            k.add(prism([(p[0] - cx, p[1]) for p in skin], .05, .03), m, bevel=.012, M=T((cx, y + .135, 0)) @ Matrix.Diagonal((1, -1, 1, 1)))
        # edge rail with rack teeth
        k.add(box(cx - w - .012, y + .05, (zt + zb) / 2 + .1, .035, .07, (zt - zb) * .80), "steel", bevel=.006)
        for t in range(26):
            k.add(box(cx - w - .036, y + .05, zb + .75 + t * .125, .022, .05, .06), "frame", bevel=0)
        pts = [(cx - w * .72, zt - 1.69), (cx + w * .72, zt - 1.69), (cx - w * .72, zb + .55), (cx + w * .72, zb + .72)]
        bolts(k, [(a, y - .002, b) for a, b in pts], (0, -1, 0), .024)
        bolts(k, [(a, y + .102, b) for a, b in pts], (0, 1, 0), .024)
    k.use("chest")
    piston(k, (.30, .92, 7.2), (.62, 1.0, 8.5), .07)
    piston(k, (-.30, .92, 7.2), (-.62, 1.0, 8.5), .07)


UPPER = .84   # torso and arms against the legs: more mass below makes it stand like a building


def build():
    k = Kit()
    pelvis(k), leg(k)
    low = set(k.joints)
    waist(k), chest(k), neck(k), head(k), arm(k), slabs(k)
    wrist = about((2.02, .04, 4.40), Matrix.Scale(1.38, 4))
    for j in k.joints:
        if j == "handL" or j[0] in "ft" and j[1].isdigit():
            k.joints[j] = (wrist @ k.joints[j][0], k.joints[j][1])
            for o in k.parts[j]:
                o.data.transform(wrist)
    c, hc = V((0, 0, 5.42)), V((0, .08, 8.82))
    G = T(c) @ Matrix.Scale(UPPER, 4) @ T(-c)
    H = G @ T(hc) @ Matrix.Scale(1.30, 4) @ T(-hc)
    for j in list(k.joints):
        if j in low:
            continue
        M = H if j == "head" or k.joints[j][1] == "head" else G
        k.joints[j] = (M @ k.joints[j][0], k.joints[j][1])
        for o in k.parts[j]:
            o.data.transform(M)
    k.clean()
    return k
