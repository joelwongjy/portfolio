"""The scooter's body, seat and wheels, rebuilt with real bevels, panel gaps and hardware. Same layout as the first-person model; origin under the rear axle."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
V = np.array
# material ids, kept in step with src/ride/scooter/look.ts
RED, BLACK, VINYL, TUBE, CHROME, STEEL, RUBBER, MAT, LENS_R, LENS_A, LENS_W, RIM, STITCH, PLATE, DARK = range(15)
smooth = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))


def rear(q):
    """Power box: a black tub, a red cover panel over the back, lamps, plate, vents."""
    k = Kit(q); n = k.seg(72)
    prof = [(.088, .148, .176), (.0885, .168, .196), (.092, .178, .206), (.100, .1835, .2115), (.13, .186, .2145), (.2, .1875, .2155), (.2415, .1875, .2145), (.2435, .1865, .2135), (.2437, .1845, .2115), (.2463, .1845, .2115), (.2465, .1865, .2135), (.249, .1875, .2142), (.29, .187, .212), (.325, .184, .207), (.352, .178, .199), (.372, .168, .187), (.386, .154, .172), (.394, .138, .155), (.3975, .12, .136), (.3985, .10, .115)]
    def sec(y, w, d, m=n): a = oval(m, w, d, 4.4, .5); return np.stack([a[:, 0], np.full(m, y), a[:, 1] + .036], 1)
    k.loft([sec(*r) for r in prof], BLACK, flip=True)
    ys = V([r[0] for r in prof if r[0] not in (.2435, .2437, .2463, .2465)]); W = V([r[1] for r in prof if r[0] in ys]); D = V([r[2] for r in prof if r[0] in ys])
    def back(a, b):            # a along x, b up: the rear face
        a, b = np.asarray(a, float), np.asarray(b, float); w, d = np.interp(b, ys, W), np.interp(b, ys, D); t = np.clip(np.abs(a) / w, 0, .9999); return np.stack([a, b, .036 + d * (1 - t ** 4.4) ** (1 / 4.4)], -1)
    # red cover, standing proud of the tub, with a moulded crease along its middle
    k.relief(back, (0, .311), (.150, .052), [(-.0016, -.002), (-.0016, .0018), (-.0008, .0036), (.0012, .0046), (.0035, .0050), (.012, .0052), (.0135, .0044), (.0150, .0044), (.0165, .0052)], RED, e=5, n=88)
    for i in range(5):         # louvres in the cover
        k.relief(back, (0, .288 + i * .0115), (.052 - .0015 * i, .0030), [(-.0006, .0040), (0, .0058), (.0007, .0060), (.0012, .0030), (.0016, .0005)], [RED, RED, RED, DARK], e=3, n=32)
    for x in (-.136, .136):
        for y in (.275, .347): p = back(V([x]), V([y]))[0]; k.screw(p + V([np.sign(x) * .0012, 0, .0045]), (np.sign(x) * .32, .05, 1), .0042, STEEL)
    # lamps in black bezels
    for s in (-1, 1):
        k.relief(back, (s * .121, .196), (.041, .0235), [(-.0015, -.002), (-.0015, .0030), (0, .0052), (.0025, .0058), (.0042, .0050), (.0050, .0020)], BLACK, e=4.5, n=48)
        k.relief(back, (s * .121, .196), (.0362, .0187), [(0, .0010), (.0002, .0048), (.0016, .0066), (.0045, .0074)], LENS_R, e=4.2, n=44)
        for j in range(5): k.relief(back, (s * .121 - .022 + j * .011, .196), (.0018, .0125), [(-.0004, .0068), (.0004, .0084), (.0012, .0088)], LENS_R, e=3, n=12)
    # enamel plate on a black holder
    k.relief(back, (0, .196), (.066, .0265), [(-.002, 0), (-.002, .0025), (-.001, .0035), (.0015, .0038)], BLACK, e=9, n=48)
    k.plate = len(k.grp); k.relief(back, (0, .196), (.0600, .0205), [(0, .0036), (0, .0048), (.0006, .0052), (.0022, .0052), (.0030, .0046)], PLATE, e=11, n=48)
    for x in (-.052, .052): k.screw(back(V([x]), V([.196]))[0] + V([0, 0, .0048]), (0, 0, 1), .0028, STEEL)
    # lower skirt vents and a tow loop
    for i in range(11): k.relief(back, (-.085 + i * .017, .128), (.0052, .0165), [(-.0008, .0006), (0, .0014), (.0008, .0012), (.0014, -.0060)], [BLACK, BLACK, DARK], e=3.4, n=16)
    # side badges: a plain red stripe with a groove, and side louvres
    def side(s):
        def f(a, b): a, b = np.asarray(a, float), np.asarray(b, float); w, d = np.interp(b, ys, W), np.interp(b, ys, D); t = np.clip(np.abs(a - .036) / d, 0, .9999); return np.stack([s * w * (1 - t ** 4.4) ** (1 / 4.4), b, a], -1)
        return f if s < 0 else (lambda a, b: f(.072 - np.asarray(a, float), b))
    for s in (-1, 1): k.relief(side(s), (.036, .322), (.105, .022), [(-.0014, -.001), (-.0014, .0016), (-.0004, .0030), (.0014, .0036), (.004, .0038)], RED, e=5, n=56)
    # anti-tip wheels on their arms, rear bumper bar
    for s in (-1, 1):
        k.tube([[s * .088, .118, .20], [s * .088, .098, .262], [s * .088, .058, .300]], .0088, TUBE, 10, 8)
        k.lathe([(0, -.012), (.019, -.012), (.0245, -.009), (.026, -.004), (.026, .004), (.0245, .009), (.019, .012), (0, .012)], [s * .088, .035, .304], [1, 0, 0], RUBBER, 20); k.lathe([(.009, -.0145), (.009, .0145), (.007, .016), (0, .016)], [s * .088, .035, .304], [s, 0, 0], STEEL, 12)
    return k


def deck(q):
    k = Kit(q)
    k.box([0, .098, -.385], [.196, .020, .315], BLACK, .006, n=28)
    # ribbed mat with a raised border
    ribs = 21; z0, z1 = -.668, -.196; rows = []; xs = V([-.183, -.180, -.172, -.170, -.09, -.048, -.046, 0, .046, .048, .09, .170, .172, .180, .183]); top = .1262; prof = []
    for i in range(ribs):
        a = z0 + .012 + (z1 - z0 - .024) * i / ribs; w = (z1 - z0 - .024) / ribs
        prof += [(a + w * .10, 0), (a + w * .22, .0030), (a + w * .60, .0030), (a + w * .74, 0)] if q > .7 else [(a + w * .1, 0), (a + w * .4, .003), (a + w * .8, 0)]
    prof = [(z0, -.006), (z0, .0024), (z0 + .008, .0024), (z0 + .009, 0)] + prof + [(z1 - .009, 0), (z1 - .008, .0024), (z1, .0024), (z1, -.006)]
    for z, h in prof:
        r = []
        for x in xs: e = abs(x); r.append([x, top + (-.006 if e > .182 else .0024 if e > .1715 else h if e > .047 or h < 0 or z in (z0, z1) else 0), z])
        rows.append(r)
    k.grid(rows, MAT, crease=28)
    for s in (-1, 1):
        zs = [(-.672, .10, .10), (-.671, .55, .55), (-.665, .85, .85), (-.652, .97, .97), (-.63, 1, 1), (-.40, 1, 1), (-.13, 1, 1), (-.108, .97, .97), (-.096, .85, .85), (-.090, .55, .55), (-.089, .1, .1)]
        rows = []
        for z, w, h in zs: a = oval(k.seg(28), .036 * w, .031 * h, 3.4, .5); rows.append(np.stack([s * .2245 + a[:, 0], .1165 + a[:, 1], np.full(len(a), z)], 1))
        k.loft(rows, RED)
        face = lambda a, b, s=s: np.stack([np.full(np.shape(a), s * .2605), np.asarray(b, float), -s * np.asarray(a, float)], -1)
        for z in (-.565, -.20):
            k.relief(face, (-s * z, .1165), (.036, .0135), [(-.0015, -.002), (-.0012, .0016), (0, .0022), (.0012, .0014)], BLACK, e=4, n=28)
            k.relief(face, (-s * z, .1165), (.0335, .0110), [(0, .0008), (.0002, .0030), (.0014, .0040)], LENS_A, e=4, n=26)
        k.relief(face, (-s * -.3825, .1165), (.115, .0085), [(-.0006, -.001), (0, .0010), (.001, .0014)], STEEL, e=6, n=40)      # sill trim
        for z in (-.62, -.32, -.14): k.screw([s * .206, .1478, z], (0, 1, 0), .0040, STEEL)
        k.box([s * .262, .1165, -.3825], [.0008, .0022, .10], DARK, .0006, n=12)
    return k


def fenders(q):
    k = Kit(q)
    for s in (-1, 1):
        for z0, a0, a1 in ((-.8, -.16, np.pi + .30), (.06, -.34, np.pi + .12)):
            m = 32 if q > .7 else 17; A = np.linspace(a0, a1, m); rows = []
            # section across the tyre: rolled lip, crown with a soft crease, rolled lip, then back underneath
            sec = [(-.0560, -.0330), (-.0585, -.0335), (-.0600, -.0318), (-.0605, -.0285), (-.0595, -.0180), (-.0550, -.0080), (-.0450, -.0018), (-.0300, .0008), (-.0165, .0014), (-.0150, .0026), (0, .0034), (.0150, .0026), (.0165, .0014), (.0300, .0008), (.0450, -.0018), (.0550, -.0080), (.0595, -.0180), (.0605, -.0285), (.0600, -.0318), (.0585, -.0335), (.0560, -.0330)]
            sec = [sec[i] for i in ((0, 2, 3, 4, 5, 6, 7, 10, 13, 14, 15, 16, 17, 18, 20) if q > .7 else (0, 3, 5, 7, 10, 13, 15, 17, 20))]
            for t, a in enumerate(A):
                e = min(t, m - 1 - t) / (m - 1); r0 = .170 + .010 * np.sin(np.clip(a, 0, np.pi)) ** 2; tuck = (1 - smooth(0, .05, e)) * .006
                rows.append([[s * (.2475 + x * (1 - tuck * 6)), .127 + np.sin(a) * (r0 + h - tuck), z0 - np.cos(a) * (r0 + h - tuck)] for x, h in sec])
            k.grid(rows, RED, flip=s > 0, crease=40)
            for end in (0, -1):    # a thin rolled edge closes each end
                R = V(rows[end]); I = R + (V([s * .2475, .127, z0]) - R) * .035; mid = (R + I) / 2 + (V(rows[end]) - V(rows[end + 1 if end == 0 else end - 1])) * .06; k.grid([R, mid, I], RED, flip=(s > 0) ^ (end == 0))
            ins = []
            for t, a in enumerate(np.linspace(a0 + .035, a1 - .035, m // 2)): ins.append([[s * (.2475 + x), .127 + np.sin(a) * (r + .0), z0 - np.cos(a) * (r + 0.)] for x, r in ((-.0555, .139), (-.054, .158), (-.03, .166), (.03, .166), (.054, .158), (.0555, .139))])
            k.grid(ins, DARK, flip=s < 0)
            for a in (.5, np.pi - .5): c = V([s * .2475, .127 + np.sin(a) * .1815, z0 - np.cos(a) * .1815]); k.screw(c - V([s * .030, .0012, 0]), (0, np.sin(a), -np.cos(a)), .0038, STEEL)
    return k


def front(q):
    """Nose: red bonnet over a black tub, lamp, grille, bumper bar, steering collar."""
    k = Kit(q); n = k.seg(64); c = -.806
    def sec(y, w, d, z=0, e=3.6): a = oval(n, w, d, e, .5); return np.stack([a[:, 0], np.full(n, y), a[:, 1] + c + z], 1)
    k.loft([sec(*r) for r in [(.084, .13, .12), (.0845, .160, .160), (.09, .174, .176), (.12, .179, .182), (.165, .180, .184), (.1695, .1795, .1835), (.17, .176, .180), (.174, .176, .180)]], BLACK, flip=True)
    k.loft([sec(*r) for r in [(.1725, .172, .176), (.1728, .1795, .1835), (.176, .1812, .1852), (.20, .1795, .183), (.224, .173, .1755, .003), (.247, .160, .160, .007), (.266, .140, .141, .010), (.281, .116, .119, .012), (.291, .092, .097, .013), (.296, .076, .081, .012)]], RED, caps=(False, False), flip=True)
    k.loft([sec(*r) for r in [(.2925, .079, .084, .012, 2.6), (.2985, .079, .084, .012, 2.6), (.3015, .076, .081, .012, 2.5), (.303, .070, .075, .011, 2.4), (.303, .062, .066, .010, 2.3), (.309, .060, .064, .009, 2.3), (.311, .062, .066, .008, 2.3), (.316, .060, .064, .006, 2.2), (.318, .056, .060, .005, 2.2), (.321, .058, .062, .004, 2.2), (.326, .055, .059, .001, 2.2), (.329, .050, .054, 0, 2.1), (.345, .047, .050, -.004, 2)]], RUBBER, caps=(False, True), flip=True)
    ys, D, Z = V([.09, .165, .176, .2, .224, .247, .266, .281]), V([.176, .184, .1852, .183, .1755, .160, .141, .119]), V([0, 0, 0, 0, .003, .007, .010, .012]); W = V([.174, .18, .1812, .1795, .173, .16, .14, .116])
    def nose(a, b): a, b = np.asarray(a, float), np.asarray(b, float); w, d, z = (np.interp(b, ys, x) for x in (W, D, Z)); t = np.clip(np.abs(a) / w, 0, .9999); return np.stack([-a, b, c + z - d * (1 - t ** 3.6) ** (1 / 3.6)], -1)
    k.relief(nose, (0, .222), (.064, .0265), [(-.002, -.003), (-.002, .004), (0, .009), (.003, .0105), (.0055, .0095), (.0065, .004)], CHROME, e=3, n=52); k.relief(nose, (0, .222), (.0570, .0195), [(0, .003), (.0004, .0062), (.003, .0082), (.008, .0092)], LENS_W, e=3, n=44)
    for i in range(9): k.relief(nose, (0, .108 + i * .0062), (.066, .0019), [(-.0005, 0), (0, .0016), (.0006, .0018)], BLACK if i % 2 else DARK, e=3, n=20)
    k.tube([[-.172, .105, -.90], [-.150, .096, -.990], [-.08, .094, -1.020], [.08, .094, -1.020], [.150, .096, -.990], [.172, .105, -.90]], .0108, TUBE, 12, 26)
    for s in (-1, 1): k.box([s * .062, .094, -1.022], [.012, .0135, .010], RUBBER, .004, n=16)
    k.tube([[.052, .300, -.735], [.066, .345, -.722], [.050, .43, -.738], [.030, .50, -.728], [.020, .535, -.705]], .0042, RUBBER, 8, 18); k.tube([[.040, .300, -.728], [.056, .345, -.712], [.040, .44, -.728], [.022, .52, -.706]], .0032, RUBBER, 8, 16)
    k.box([.034, .455, -.734], [.022, .004, .008], BLACK, .002, n=12)
    return k


def seat(q):
    """Cushion, low back rest, arm rests, post and runners."""
    k = Kit(q); n = k.seg(84); g = np.random.default_rng(4)
    k.lathe([(.034, .398), (.034, .404), (.030, .408), (.0225, .409), (.0225, .462), (.036, .466), (.046, .467), (.046, .473)], [0, 0, .015], [0, 1, 0], CHROME, 28)
    k.lathe([(.055, .396), (.052, .404), (.040, .4065), (.034, .4065)], [0, 0, .015], [0, 1, 0], BLACK, 28)
    k.box([0, .4775, 0], [.125, .0075, .135], BLACK, .003, n=24)
    for s in (-1, 1): k.box([s * .100, .4885, -.005], [.012, .0045, .165], STEEL, .002, n=16)
    k.tube([[.12, .474, -.10], [.19, .470, -.145], [.232, .465, -.165]], .0055, TUBE, 8, 8); k.tube([[.222, .4665, -.161], [.262, .462, -.176]], .0105, RUBBER, 10, 4)
    # cushion: shell, boxed side with piping top and bottom, crown with a sewn centre panel
    cz, W, D, E = -.028, .238, .222, 3.3
    def ring(s, y, grow=0): a = oval(n, W * s, D * s, E, .5) * (1 + np.reshape(grow, (-1, 1)) / .225); return np.stack([a[:, 0], np.broadcast_to(y, n) + 0., a[:, 1] + cz], 1)
    def crown(x, z):
        x, z = np.asarray(x, float), np.asarray(z, float) - cz; r = (np.abs(x / W) ** E + np.abs(z / D) ** E) ** (1 / E)
        y = .578 + .013 * (1 - smooth(.72, 1.0, r)) - .010 * np.exp(-((x / .12) ** 2) - ((z - .03) / .12) ** 2) - .020 * smooth(.45, 1, -z / D) + .008 * smooth(.4, .9, np.abs(x) / W) * (1 - smooth(.9, 1, r))
        return y
    base = [(.93, .4905), (.975, .4935), (.990, .5000), (.994, .5055)]
    k.loft([ring(s, y) for s, y in base], BLACK, caps=(True, False), flip=True)
    def pip(y, s): return [ring(s, y - .0042, -.001), ring(s, y - .0030, .0022), ring(s, y, .0040), ring(s, y + .0030, .0022), ring(s, y + .0042, -.001)]
    lo, hi = .5085, .5660; rows = pip(lo, .985)
    for i, y in enumerate(np.linspace(lo + .006, hi - .006, 6)): b = np.sin(np.pi * i / 5); th = np.arange(n) / n * TAU; rows.append(ring(.985, y, .0035 * b + .0011 * b * np.sin(th * 23 + i) * np.sin(th * 5 + 1)))
    edge = lambda s: crown(*(lambda r: (r[:, 0], r[:, 2]))(ring(s, 0)))
    rows += [r + [0, 1, 0] * (0 * r) for r in pip(hi, .985)]
    k.loft(rows, VINYL, caps=(False, False), flip=True, crease=50)
    S = [.978, .965, .94, .90, .84, .77, .715, .7060, .7000, .6940, .685, .63, .5, .32, .15, 0] if q > .7 else [.978, .95, .88, .77, .706, .70, .694, .6, .35, 0]
    rows = []
    for s in S:
        r = ring(s, 0); y = crown(r[:, 0], r[:, 2]) - .0065 * smooth(.93, .985, s) - .0050 * np.exp(-((s - .70) / .006) ** 2)
        for zz in (-.075, .055): y = y - (.0042 * np.exp(-((r[:, 2] - cz - zz) / .005) ** 2) * (1 - smooth(.66, .70, s)) if q > .7 else 0)
        r[:, 1] = y; rows.append(r)
    k.loft(rows, VINYL, caps=(False, False), flip=True, crease=60)
    # low back rest: padded front, piping, moulded rear shell. rake about its foot
    H, WB, foot, rake = .205, .200, V([0, .648, .196]), .17; up, out = V([0, np.cos(rake), np.sin(rake)]), V([0, -np.sin(rake), np.cos(rake)])
    def place(x, y, z): bow = (np.asarray(x) / .21) ** 2; return foot + np.outer(np.ravel(x), [1, 0, 0]) + np.outer(np.ravel(y) + H / 2, up) + np.outer(np.ravel(z) - .034 * np.ravel(bow), out)
    def br(s, z, grow=0, m=n):
        a = oval(m, WB * s + grow, H / 2 * s + grow, 3.6, .5); return place(a[:, 0] * (1 - .05 * smooth(0, .1, a[:, 1])), a[:, 1], z)
    pad = [br(.985, -.012), br(.99, -.018), br(.985, -.030), br(.965, -.040), br(.92, -.047), br(.84, -.0510), br(.79, -.0515), br(.780, -.0490), br(.772, -.0470), br(.764, -.0490), br(.754, -.0520), br(.6, -.0540), br(.3, -.0545), br(0, -.0545)]
    if q < .7: pad = [pad[i] for i in (0, 2, 4, 5, 7, 8, 9, 11, 13)]
    k.loft(pad, VINYL, caps=(False, False), flip=False, crease=55)
    k.loft([br(.985, -.0125, -.001), br(.985, -.0112, .0024), br(.985, -.0080, .0042), br(.985, -.0050, .0024), br(.985, -.0038, -.001)], VINYL, caps=(False, False), flip=True, crease=60)
    shell = [br(.982, -.005), br(.985, .004), br(.975, .0100), br(.95, .0135), br(.90, .0150), br(.86, .0150), br(.850, .0130), br(.838, .0130), br(.828, .0150), br(.6, .0155), br(.3, .0155), br(0, .0155)]
    k.loft(shell if q > .7 else [shell[i] for i in (0, 2, 4, 5, 6, 7, 8, 11)], BLACK, caps=(False, False), flip=True, crease=36)
    rear_face = lambda a, b: (lambda p: p.reshape(np.shape(a) + (3,)))(place(-np.asarray(a, float), np.asarray(b, float), np.full(np.size(a), .0155)))
    face = lambda a, b: rear_face(-np.asarray(a, float), b)
    for x in (-.150, .150):
        for y in (-.066, .066): k.screw(face(V([x]), V([y]))[0], out, .0050, STEEL)
    k.relief(face, (0, .055), (.056, .0125), [(-.0010, -.001), (-.0010, .0012), (0, .0022), (.0012, .0022), (.0020, .0014)], [CHROME, CHROME, CHROME, RED], e=2.6, n=44)      # oval badge, no lettering
    k.relief(face, (0, -.050), (.104, .0085), [(-.0016, -.001), (-.0014, .0012), (0, .0022), (.0014, .0014)], BLACK, e=5, n=44); k.relief(face, (0, -.050), (.1010, .0058), [(0, .0008), (.0004, .0022), (.0012, .0026)], LENS_R, e=5, n=40)
    # stitches as little raised beads: along the crown seam, back pad seam
    if q > .7:
        def beads(curve, nrm, count, L=.0040):
            d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.vstack([curve, curve[:1]]), axis=0), axis=1))]; t = np.arange(count) / count * d[-1]; C = np.vstack([curve, curve[:1]]); p = np.stack([np.interp(t, d, C[:, j]) for j in range(3)], 1); p2 = np.stack([np.interp((t + 1e-3) % d[-1], d, C[:, j]) for j in range(3)], 1); T = unit(p2 - p); Nn = np.broadcast_to(nrm, p.shape); B = np.cross(T, Nn); r = .00085; P_, F_ = [], []
            for a, tt, bb, nn in zip(p, T, B, Nn): i = len(P_); P_ += [a - tt * L / 2, a - tt * L * .28 + bb * r, a - tt * L * .28 + nn * r, a - tt * L * .28 - bb * r, a + tt * L * .28 + bb * r, a + tt * L * .28 + nn * r, a + tt * L * .28 - bb * r, a + tt * L / 2]; F_ += [[i, i + 1, i + 2], [i, i + 2, i + 3], [i + 1, i + 4, i + 5], [i + 1, i + 5, i + 2], [i + 2, i + 5, i + 6], [i + 2, i + 6, i + 3], [i + 7, i + 5, i + 4], [i + 7, i + 6, i + 5]]
            k.add(P_, F_, STITCH, 80)
        r = ring(.735, 0); r[:, 1] = crown(r[:, 0], r[:, 2]) + .0002; beads(r, V([0, 1., 0]), 150)
        beads(br(.812, -.0520, m=n), -out, 110)
    # brackets, arms
    for s in (-1, 1):
        k.tube([[s * .092, .486, .09], [s * .092, .492, .182], [s * .092, .55, .226], [s * .092, .665, .240]], .0115, TUBE, 12, 16); k.box(place(s * .092, -.055, .0235)[0], [.020, .030, .007], BLACK, .002, R=np.stack([[1, 0, 0], up, out], 1), n=16)
        k.tube([[s * .125, .478, .085], [s * .238, .476, .100], [s * .276, .490, .104], [s * .289, .53, .104], [s * .2895, .62, .100], [s * .2895, .725, .088]], .0118, TUBE, 14, 24)
        k.lathe([(.0165, -.02), (.0185, -.017), (.0185, .017), (.0165, .02)], [s * .2895, .728, .088], [0, 1, -.12], BLACK, 18); k.lathe([(.012, 0), (.012, .004), (.009, .006), (0, .006)], [s * .3080, .728, .088], [s, 0, 0], STEEL, 14)
        rows = []
        for z, w, h, dy in [(-.196, .25, .35, -.002), (-.193, .62, .70, -.001), (-.182, .88, .90, 0), (-.160, 1, 1, 0), (-.05, 1.04, 1, .001), (.07, 1, 1, 0), (.105, .92, .92, 0), (.118, .66, .70, 0), (.121, .25, .3, 0)]: a = oval(k.seg(30), .029 * w, .0165 * h, 2.9, .5); rows.append(np.stack([s * .2895 + a[:, 0], .7655 + dy + a[:, 1] - z * .02, np.full(len(a), z)], 1))
        k.loft(rows, VINYL, crease=55)
        k.box([s * .2895, .7475, -.035], [.0215, .0045, .140], BLACK, .003, n=20)
    return k


def wheel(q):
    """Axle along x; outer side at +x. The tread's sipes are drawn by the shader, everything with an outline is built."""
    k = Kit(q); hi = q > .7; n = 48 if hi else 28; a = np.arange(n) / n * TAU
    side = [(.0800, .0270), (.0850, .0325), (.0930, .0368), (.1035, .0386), (.1078, .0393), (.1100, .0384), (.1175, .0345), (.1232, .0285), (.1262, .0172), (.1271, .0060)] if hi else [(.0800, .0270), (.0900, .0355), (.1060, .0390), (.1185, .0335), (.1262, .0180)]
    prof = side + [(r, -x) for r, x in side[::-1]]; k.grid([np.stack([np.full(n, x), np.cos(a) * r, np.sin(a) * r], 1) for r, x in prof], RUBBER, True, True, 46)
    lathe = lambda pr, m, seg, cr=32: k.grid([np.stack([np.full(seg, x), np.cos(np.arange(seg) / seg * TAU) * r, np.sin(np.arange(seg) / seg * TAU) * r], 1) for r, x in pr], m, True, False, cr)
    lathe([(.0835, .0300), (.0822, .0345), (.0795, .0352), (.0772, .0338), (.0745, .0285), (.0700, .0265), (.0690, .0120)] if hi else [(.0835, .0310), (.0800, .0352), (.0750, .0290), (.0690, .0120)], RIM, n)
    lathe([(.0700, .0125), (.0350, .0100), (.0150, .0100)], DARK, n // 2); lathe([(.0835, -.0290), (.0700, -.0200), (.0200, -.0180), (0, -.0180)], RIM, n // 2)
    lathe([(.0330, .0110), (.0325, .0285), (.0300, .0312), (.0165, .0322), (.0155, .0335)] if hi else [(.0330, .0110), (.0320, .0300), (.0155, .0325)], RIM, 30 if hi else 18)
    lathe([(.0140, .0315), (.0140, .0365), (.0125, .0385), (.0050, .0395), (0, .0395)] if hi else [(.0140, .0315), (.0130, .0385), (0, .0395)], BLACK, 18 if hi else 10)
    for i in range(5):         # five spokes, crowned, flaring into the rim
        t = i / 5 * TAU; er, et = V([0, np.cos(t), np.sin(t)]), V([0, -np.sin(t), np.cos(t)]); rows = []
        for r in ([.028, .036, .046, .057, .066, .0725] if hi else [.028, .045, .060, .0725]):
            w = .0105 + .0050 * ((r - .028) / .045) ** 1.6 + .004 * smooth(.040, .030, r); x = .0310 - .0050 * smooth(.03, .0725, r) ; e = [(-1, -.0140), (-1, -.0022), (-.86, 0), (-.40, .0010), (0, -.0012), (.40, .0010), (.86, 0), (1, -.0022), (1, -.0140)] if hi else [(-1, -.0140), (-.92, 0), (0, .0004), (.92, 0), (1, -.0140)]
            rows.append(V([er * r + et * w * u + V([x + h, 0, 0]) for u, h in e]))
        k.grid(rows, RIM, False, False, 40); t += TAU / 10; k.lathe([(.0036, 0), (.0036, .0030), (.0026, .0038), (0, .0038)] if hi else [(.0036, .001), (.0030, .0036), (0, .0038)], [.0312, np.cos(t) * .0235, np.sin(t) * .0235], [1, 0, 0], STEEL, 8 if hi else 6, start=t)
    return k


def build(q=1.0, wheels=1.0):
    body = [f(q) for f in (rear, deck, fenders, front)]; out = {}
    m = [k.orient().mesh() for k in body]; cat = lambda L: {**{x: np.concatenate([a[x] for a in L]) for x in ("p", "n", "m", "uv", "edge")}, "f": np.concatenate([a["f"] + o for a, o in zip(L, np.cumsum([0] + [len(a["p"]) for a in L]))])}
    out["body"] = cat(m); out["fenders"] = m[2]; out["frame"] = cat([m[0], m[1], m[3]]); out["seat"] = seat(q).orient().mesh(); out["wheel"] = wheel(min(q, wheels)).orient().mesh(); return out


COLOUR = {RED: (.42, .012, .016), BLACK: (.022, .023, .025), VINYL: (.020, .021, .023), TUBE: (.015, .015, .016), CHROME: (.75, .76, .78), STEEL: (.5, .51, .53), RUBBER: (.018, .018, .018), MAT: (.03, .03, .031), LENS_R: (.5, .01, .01), LENS_A: (.75, .22, .01), LENS_W: (.85, .87, .9), RIM: (.52, .53, .55), STITCH: (.35, .34, .33), PLATE: (.75, .73, .66), DARK: (.004, .004, .004)}
if __name__ == "__main__":
    import bpy, show; q = float(sys.argv[sys.argv.index("--") + 1]) if "--" in sys.argv else 1.
    P = build(q); print({k: (len(v["p"]), len(v["f"])) for k, v in P.items()}, "total tris", len(P["body"]["f"]) + len(P["seat"]["f"]) + 4 * len(P["wheel"]["f"]))
    show.clear(); show.stage((1000, 800), samples=32)
    def put(name, m, M=np.eye(4)):
        me = bpy.data.meshes.new(name); p = m["p"] @ M[:3, :3].T + M[:3, 3]; n = m["n"] @ M[:3, :3].T; S = lambda v: np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1)
        me.from_pydata(S(p).tolist(), [], m["f"].tolist()); me.update(); me.shade_smooth(); me.normals_split_custom_set_from_vertices(S(n).tolist())
        for i in range(15):
            mt = bpy.data.materials.get(f"m{i}") or bpy.data.materials.new(f"m{i}"); mt.use_nodes = True; b = mt.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*COLOUR[i], 1); b.inputs["Roughness"].default_value = {RED: .25, CHROME: .15, STEEL: .35, RIM: .4, VINYL: .45, TUBE: .3}.get(i, .6); b.inputs["Metallic"].default_value = 1 if i in (CHROME, STEEL) else 0
            if i in (RED, LENS_R, LENS_A, LENS_W): b.inputs["Coat Weight"].default_value = 1
            me.materials.append(mt)
        me.polygons.foreach_set("material_index", m["m"][m["f"][:, 0]].astype(np.int32)); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    put("body", P["body"]); put("seat", P["seat"])
    for x, z in ((-.2475, -.8), (.2475, -.8), (-.2475, .06), (.2475, .06)):
        M = np.eye(4); M[:3, 3] = (x, .127, z)
        if x < 0: M[0, 0] = -1; M[2, 2] = -1
        put("w", P["wheel"], M)
    O = os.environ["RIDER_WORK"] + "/old/"
    if os.path.exists(O + "tiller.v"): show.mesh("tiller", np.fromfile(O + "tiller.v", np.float32).reshape(-1, 8)[:, :3], np.fromfile(O + "tiller.i", np.uint32).reshape(-1, 3), (.02, .02, .022), .5)
    W_ = os.environ["RIDER_WORK"]
    for name, e, l, f in (("back", [0, 1.1, 2.2], [0, .45, 0], 36), ("q", [-1.5, .95, 1.4], [0, .45, -.25], 36), ("lamp", [-.35, .42, .85], [0, .25, .2], 34), ("seat", [-.5, 1.05, -.6], [0, .62, .03], 38), ("wheel", [.75, .25, .35], [.24, .13, .05], 32), ("front", [.9, .6, -1.9], [0, .3, -.6], 38)): show.shoot(f"{W_}/s_{name}.png", e, l, f)
