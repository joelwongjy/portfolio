"""Everything on the rider that is not cloth: skin, hair, cap, glasses, sneakers, socks. All in the body's rest pose with skin weights."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from body import *
from kit import Kit, oval, sgp, unit, TAU
V = np.array
smooth = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
TWILL, UNDER, LEATHER, SOLE, SOCK, LACE, ACCENT, LENS, FRAME, BRASS, THREAD, TEE = range(15, 27)


def subdivide(q, quv, arrays, uvs):
    """One Catmull-Clark step; every array is carried by the same linear rule."""
    n = max(a.shape[0] for a in arrays); e = np.sort(np.stack([q, np.roll(q, -1, 1)], 2).reshape(-1, 2), 1); E, inv, cnt = np.unique(e, axis=0, return_inverse=True, return_counts=True); inv = inv.reshape(-1); fe = inv.reshape(-1, 4); m = len(E); out = []
    fsum = lambda F, idx, size: (lambda o: (np.add.at(o, idx, F), o)[1])(np.zeros((size, F.shape[1])))
    inner = cnt == 2; vb = np.zeros(n, bool); vb[E[~inner].ravel()] = True; val = np.bincount(q.ravel(), minlength=n)
    for A in arrays:
        F = A[q].mean(1); mid = (A[E[:, 0]] + A[E[:, 1]]) / 2; S = fsum(np.repeat(F, 4, 0), inv, m); ed = np.where(inner[:, None], (mid * 2 + S) / 4, mid)
        Q = fsum(np.repeat(F, 4, 0), q.ravel(), n) / np.maximum(val, 1)[:, None]; r = np.zeros((n, A.shape[1])); d = np.bincount(E.ravel(), minlength=n); np.add.at(r, E[:, 0], mid); np.add.at(r, E[:, 1], mid); r /= np.maximum(d, 1)[:, None]; k = np.maximum(val, 3)[:, None]; P = (Q + 2 * r + (k - 3) * A) / k
        b = np.zeros((n, A.shape[1])); Eb = E[~inner]; np.add.at(b, Eb[:, 0], mid[~inner]); np.add.at(b, Eb[:, 1], mid[~inner]); P[vb] = (A[vb] + b[vb] / 2) / 2; P[val == 0] = A[val == 0]; out.append(np.concatenate([P, ed, F]))
    f = np.arange(len(q)) + n + m; nq = np.concatenate([np.stack([q[:, k], fe[:, k] + n, f, fe[:, k - 1] + n], 1) for k in range(4)])
    u = uvs[quv]; c = u.mean(1); nu = np.concatenate([np.stack([u[:, k], (u[:, k] + u[:, (k + 1) % 4]) / 2, c, (u[:, k] + u[:, k - 1]) / 2], 1) for k in range(4)]); return nq, nu, out


def normals(p, f):
    g = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]); n = np.zeros_like(p); [np.add.at(n, f[:, k], g) for k in range(3)]; return unit(n)


def bones(b, *names): return [IDX[n + s] if n + s in IDX else IDX[n] for n in names for s in ((".L", ".R") if n + ".L" in IDX else ("",))]


def skin_parts(b):
    """Visible skin: head and neck, arms from inside the sleeves, legs from inside the shorts to the socks."""
    q, qu, w, v = b.quads, b.quaduv, b.w, b.v; W = lambda *n: w[:, bones(b, *n)].sum(1); fing = [f"finger{i}-{j}" for i in range(1, 6) for j in range(1, 4)]
    # only faces reachable from outside: drop the mouth cavity
    head = W("head", "neck01", "neck02", "neck03"); torso = (head > .02) & (v[:, 1] > 1.40)
    arm = W("upperarm02", "lowerarm01", "lowerarm02", "wrist", *fing); leg = (W("upperleg02", "lowerleg01", "lowerleg02") > .35) & (v[:, 1] < .76) & (v[:, 1] > .118); keep = ((head > .4) | torso | (arm > .35) | leg)[q].all(1)
    inside = np.zeros(len(q), bool); c = v[q].mean(1); inside |= (np.abs(c[:, 0]) < .034) & (c[:, 1] > 1.585) & (c[:, 1] < 1.64) & (c[:, 2] < .106) & (c[:, 2] > .045)
    q, qu = q[keep & ~inside], qu[keep & ~inside]; hand = W("wrist", *fing) > .5
    # smooth once everywhere, the hands included
    nq, nu, (nv, nw, tag) = subdivide(q, qu, [v, w, np.stack([head, arm, W(*fing, "wrist"), leg.astype(float)], 1)], b.vt); nw = np.where(nw < .004, 0, nw); nw /= nw.sum(1, keepdims=True) + 1e-9
    C = Crown(b); d = nv - C.c; e = np.arctan2(d[:, 1], np.hypot(d[:, 0], d[:, 2])); az = np.arctan2(d[:, 0], d[:, 2]); nv = nv - unit(d) * (.007 * smooth(C.hem(az) + .02, C.hem(az) + .12, e) * (tag[:, 0] > .5) * (np.abs(az) < 2.55))[:, None]      # the scalp gives way under the cap
    tri = np.concatenate([nq[:, [0, 1, 2]], nq[:, [0, 2, 3]]]); tuv = np.concatenate([nu[:, [0, 1, 2]], nu[:, [0, 2, 3]]]); return nv, nw, tri, tuv, tag


# ------------------------------------------------------------------ cap
class Crown:
    """A six panel cap fitted round the skull: position from azimuth (0 at the forehead) and height t from the hem to the button."""
    def __init__(s, b):
        u = np.unique(b.quads); H = b.v[u][b.w[u][:, IDX["head"]] > .7]; s.c = V([0, 1.672, .056]); H = H[(np.abs(H[:, 0]) < .0775)] - s.c; s.top = .124
        A = np.linspace(-np.pi, np.pi, 73); r = np.zeros((73, 12)); s.E = np.linspace(-.1, 1.4, 12); az = np.arctan2(H[:, 0], H[:, 2]); el = np.arctan2(H[:, 1], np.hypot(H[:, 0], H[:, 2])); R = np.linalg.norm(H, axis=1)
        for i, a in enumerate(A):
            for j, e in enumerate(s.E): d = np.hypot(np.abs((az - a + np.pi) % TAU - np.pi) * np.cos(e), el - e); w = np.exp(-(d / .16) ** 2); r[i, j] = (w * R).sum() / w.sum()
        s.A, s.r = A, r
    def skull(s, a, e):
        a = (np.asarray(a, float) + np.pi) % TAU - np.pi; i = np.clip((a + np.pi) / TAU * 72, 0, 71.999); j = np.clip((np.asarray(e, float) + .1) / 1.5 * 11, 0, 10.999); i0, j0 = i.astype(int), j.astype(int); f, g = i - i0, j - j0; r = s.r; return (r[i0, j0] * (1 - f) + r[i0 + 1, j0] * f) * (1 - g) + (r[i0, j0 + 1] * (1 - f) + r[i0 + 1, j0 + 1] * f) * g
    def hem(s, a): return .17 + .10 * np.cos(a) + .035 * np.cos(2 * a) + .075 * np.exp(-(((np.asarray(a) + np.pi) % TAU - np.pi) / .9) ** 2)          # elevation of the lower edge: higher on the forehead, low at the back
    def at(s, a, t, out=0.):
        a, t = np.broadcast_arrays(np.asarray(a, float), np.asarray(t, float)); e0 = s.hem(a); e = e0 + (np.pi / 2 - e0) * t; r = s.skull(a, np.minimum(e, 1.38)) + .0085 + .0045 * np.exp(-(t / .16) ** 2) * (np.cos(a) > 0) * np.cos(a)
        # cotton stands off the skull: front panels rise straighter, the crown is a little boxy
        r = r + .0035 + .0135 * smooth(0, .62, t) + .0065 * np.exp(-((t - .45) / .3) ** 2) * (np.cos(a) > 0) * np.cos(a) ** 2; k = np.abs(((a / TAU * 6 + .5) % 1) - .5) * 2        # 0 on a seam, 1 mid panel
        r = r + (.0022 * np.sin(np.pi * np.clip(k, 0, 1) / 2) - .0011) * smooth(0, .15, t) * (1 - smooth(.9, 1, t)) + out
        d = np.stack([np.sin(a) * np.cos(e), np.sin(e) * (1 + 0 * a), np.cos(a) * np.cos(e)], -1); return s.c + d * r[..., None]


def cap(b, q=1.0):
    k = Kit(q); C = Crown(b); n = k.seg(108); arch = lambda a: .33 * np.sqrt(np.clip(1 - ((np.abs(a) - np.pi) / .47) ** 2, 0, 1))          # half-moon opening at the back
    m = 13 if q > .7 else 8; T = V([0, .02, .04, .08, .14, .22, .32, .43, .55, .67, .79, .9, .975, 1]) if q > .7 else V([0, .03, .09, .2, .35, .52, .7, .87, 1]); a = np.concatenate([np.linspace(-np.pi, np.pi, n + 1)]); a = a + .0 * a
    a = np.sort(np.concatenate([a, [np.pi - .47, -np.pi + .47, np.pi - .44, -np.pi + .44]])); lo = arch(a); rows = [C.at(a, lo + (1 - lo) * t) for t in T]; S = V([(a) * .088, 0 * a]).T; uv = [np.stack([a * .092 * np.cos(t * 1.35) + .5, np.full(len(a), t * .125 + .1)], 1) for t in T]
    k.grid(rows, TWILL, uv=uv, crease=60)
    ins = [C.at(a, lo + .000, -.0022), C.at(a, lo + (1 - lo) * .10, -.0030), C.at(a, lo + (1 - lo) * .45, -.0040), C.at(a, 1 - .04 * (1 - lo), -.004)]; k.grid([rows[0]] + ins, UNDER, flip=True, crease=60)
    # bound edge round the hem and the opening
    k.tube(C.at(a, lo, .0002), .0013, TWILL, 6, caps=False)
    for s in (-1, 1): pass
    st = np.linspace(np.pi - .52, np.pi + .52, 21); f = [C.at(st, .012, .0030 + 0 * st), C.at(st, .075, .0030 + 0 * st), C.at(st, .080, .0018 + 0 * st), C.at(st, .008, .0018 + 0 * st)]; k.grid(f + [f[0]], ACCENT if False else UNDER, crease=30)          # strap
    x0 = C.at(V([np.pi + .16]), V([.044]), V([.0042]))[0]; nrm = unit(x0 - C.c); tx = unit(np.cross([0, 1, 0], nrm)); ty = np.cross(nrm, tx); fr = lambda w, h, z: np.stack([x0 + tx * x + ty * y + nrm * z for x, y in oval(20, w, h, 5, .5)])
    k.loft([fr(.0085, .0095, -.001), fr(.0085, .0095, .0012), fr(.0076, .0086, .0018), fr(.0062, .0070, .0018), fr(.0058, .0066, .0004)], BRASS, caps=(False, False)); k.tube([x0 - ty * .008 + nrm * .0012, x0 + ty * .008 + nrm * .0012], .0010, BRASS, 6)
    # button, eyelets
    k.lathe([(.0088, -.002), (.0090, .0008), (.0078, .0028), (.004, .0040), (0, .0043)], C.at(V([0.]), V([1.]))[0], [0, 1, 0], TWILL, 18)
    for i in range(6): p0 = C.at(V([(i + .0) * TAU / 6 + TAU / 12]), V([.62]))[0]; k.lathe([(.0036, -.0004), (.0036, .0006), (.0028, .0011), (.0017, .0007), (.0015, -.0010)], p0, p0 - C.c, THREAD, 12)
    # stitches: twin rows beside every seam and round the hem
    def dash(p, nn, count, L=.0030, r=.00042, mat=THREAD):
        d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; t = (np.arange(count) + .5) / count * d[-1]; at = lambda t, X: np.stack([np.interp(t, d, X[:, j]) for j in range(3)], 1); P0, P1, N = at(t - L / 2, p), at(t + L / 2, p), unit(at(t, nn)); B = unit(np.cross(P1 - P0, N)) * r; q4 = np.stack([P0 - B, P0 + B, P1 + B, P1 - B], 1) + N[:, None] * .00035; k.add(q4.reshape(-1, 3), np.concatenate([np.stack([np.arange(count) * 4 + j for j in t3], 1) for t3 in ((0, 1, 2), (0, 2, 3))]), mat, 80)
    if q > .7:
        for i in range(6):
            a0 = i * TAU / 6 + TAU / 12 * 0; 
            for o in (-.0038, .0038):
                t = np.linspace(.36 if i == 3 else .03, .955, 40); r = np.maximum(.012, .092 * np.cos(t * 1.45)); p = C.at(a0 + o / r, t, .0003); dash(p, p - C.c, 26)
        h = np.linspace(-np.pi + .56, np.pi - .56, 120)
        for t in (.045, .16): p = C.at(h, 0 * h + t, .0003); dash(p, p - C.c, 120)
        g = np.linspace(-1, 1, 40); aa = np.pi + g * .49; p = C.at(aa, .33 * np.sqrt(np.clip(1 - (g * .995) ** 2, 0, 1)) + .035, .0004); dash(p, p - C.c, 30)
    # brim: curved, stitched in rows, two layers
    def brim(x, y, z=0.):      # x along the forehead -1..1, y 0 at the crown to 1 at the lip
        x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float)); a = x * .98; p = C.at(a, 0 * a + .012, .0004); L = .071 * np.maximum(1 - np.abs(x) ** 2.7, 0) ** .72 + .0022; f = p + np.stack([x * .010, 0 * x, L], -1) * y[..., None]; f[..., 1] += -.003 * y - .012 * y * y + (.0200 * np.cos(x * 1.20) - .0200) * smooth(0, 1, y) * (L / .0732) + z; return f
    xs = np.linspace(-1, 1, 33 if q > .7 else 19); ys = [0, .15, .3, .45, .6, .75, .9, .975, 1] if q > .7 else [0, .3, .65, 1]
    k.grid([brim(xs, y, .0016) for y in ys], TWILL, flip=True, uv=[np.stack([xs * .10 + 1, np.full(len(xs), 1 + y * .07)], 1) for y in ys], crease=50); k.grid([brim(xs, y, -.0016) for y in ys], UNDER, crease=50, uv=[np.stack([xs * .10 + 1, np.full(len(xs), 2 + y * .07)], 1) for y in ys]); e = brim(xs, 1.); k.tube(e, .0019, TWILL, 6, caps=False)
    if q > .7:
        for y in (.18, .36, .54, .72, .90): p = brim(np.linspace(-.93, .93, 60), y, .0019); dash(p, np.broadcast_to([0, 1., .3], p.shape), 46)
    return k, C


# ------------------------------------------------------------------ glasses
def glasses(b, q=1.0):
    k = Kit(q); c = V([.0315, 1.6765, .160])
    def lens(s):               # wrapped a little round the face
        def f(x, y, z=0.): x, y = np.asarray(x, float), np.asarray(y, float); X = s * c[0] + x; return np.stack([X, c[1] + y + 0 * x, c[2] + z - 3.1 * X ** 2 - .35 * np.asarray(y) ** 2 * 10 + 0 * x], -1)
        return f
    for s in (-1, 1):
        f = lens(s); n = k.seg(36); sh = lambda w, h: oval(n, w, h, 2.9, .5) * 1.0; g = lambda w, h, z: (lambda o: f(o[:, 0] * (1 + .06 * o[:, 1] / h), o[:, 1], z))(sh(w, h))
        k.loft([g(.0262, .0205, -.0015), g(.0268, .0211, 0), g(.0262, .0205, .0016), g(.0240, .0183, .0018), g(.0232, .0175, .0008), g(.0232, .0175, -.0012)], FRAME, caps=(False, False), flip=False)
        o = sh(.0236, .0179); k.grid([f(o[:, 0] * r, o[:, 1] * r, .0004 + .0022 * (1 - r * r)) for r in (1, .7, .35, 0)], LENS, True)
        h = f(s * .0262, .009)[None][0]; ear = V([s * .0800, 1.690, .045]); p = V([h + [s * .001, 0, -.001], h + [s * .0095, 0, -.0065], [s * .0775, 1.6855, .110], [s * .0815, 1.688, .070], ear, [s * .0795, 1.676, .026], [s * .0755, 1.655, .016]]); k.tube(p, [.0032, .0032, .0026, .0022, .0021, .0022, .0016], FRAME, 8, 22)
    k.tube([lens(1)(-.0245, .005), [0, 1.6835, .1625], lens(-1)(.0245, .005)], .0024, FRAME, 8, 8)
    k.grid([[[-.034, y, .104], [-.022, y, .117], [0, y, .125], [.022, y, .117], [.034, y, .104]] for y in (1.572, 1.632)], UNDER, flip=True); k.grid([[[-.034, y, .104], [-.022, y, .117], [0, y, .125], [.022, y, .117], [.034, y, .104]] for y in (1.572, 1.632)], UNDER); return k      # dark behind the lips


# ------------------------------------------------------------------ sneakers and socks, left foot; the right one is mirrored
def shoe(b, s, q=1.0):
    k = Kit(q); a, t = b.at("foot" + s), b.at("toe" + s); o = 1 if s == ".L" else -1; f = unit(V([t[0] - a[0], 0, t[2] - a[2]])); out = V([f[2], 0, -f[0]]) * o            # out: away from the other foot
    base = V([a[0], -.0300, a[2]]); W = lambda z, x, y: base + np.multiply.outer(np.asarray(z, float), f) + np.multiply.outer(np.asarray(x, float), out) + np.multiply.outer(np.asarray(y, float), [0, 1., 0])
    Z0, Z1 = -.082, .222; Z = lambda u: Z0 + (Z1 - Z0) * u
    zs = V([-.082, -.078, -.066, -.045, -.01, .03, .07, .11, .145, .175, .198, .213, .220, .222]); wo = V([.002, .015, .0265, .0345, .0370, .0385, .0430, .0490, .0505, .0465, .0370, .0235, .0110, .002]); wi = V([.002, .015, .0265, .0340, .0345, .0325, .0350, .0420, .0455, .0430, .0350, .0225, .0105, .002]); cx = 0
    pch = lambda x, y, z: (lambda i, h: ((2 * h ** 3 - 3 * h ** 2 + 1) * y[i] + (-2 * h ** 3 + 3 * h ** 2) * y[i + 1] + (h ** 3 - 2 * h ** 2 + h) * g_(x, y)[i] * (x[i + 1] - x[i]) + (h ** 3 - h ** 2) * g_(x, y)[i + 1] * (x[i + 1] - x[i])))(*(lambda i: (i, (z - x[i]) / (x[i + 1] - x[i])))(np.clip(np.searchsorted(x, z, "right") - 1, 0, len(x) - 2)))
    g_ = lambda x, y: np.gradient(y, x)
    n = k.seg(64) // 2; th = np.linspace(0, np.pi, n + 1); zz = Z0 + (Z1 - Z0) * (.5 - .5 * np.cos(th)); so, si = np.maximum(pch(zs, wo, zz), .001), np.maximum(pch(zs, wi, zz), .001); ring_z = np.r_[zz, zz[-2:0:-1]]; ring_x = np.r_[so, -si[-2:0:-1]]
    def ring(y, grow=0., toe=0.):
        c = V([.07, 0]); d = np.stack([ring_z - .07, ring_x], 1); L = np.linalg.norm(d, axis=1, keepdims=True); p = c + d * (1 + grow / L); lift = .013 * smooth(.13, .222, ring_z) ** 1.3 + .003 * smooth(-.05, -.082, ring_z); return W(p[:, 0], p[:, 1], y + lift)
    # cup sole: chamfer, wall with a scored line, top lip with a stitched groove
    prof = [(0, -.004), (.0006, -.0015), (.0025, .0002), (.0060, .0016), (.0075, .0010), (.0082, .0018), (.0190, .0024), (.0235, .0020), (.0262, .0008), (.0272, -.0012), (.0268, -.0030)]; k.loft([ring(y, g) for y, g in prof], SOLE, caps=(True, False), flip=o < 0, crease=30); k.grid([ring(y, g) for y, g in ((.0118, .0019), (.0121, .0027), (.0150, .0029), (.0153, .0021))], ACCENT, True, False, crease=30)
    # upper: arch sections along the foot
    m = 12 if q > .7 else 7; zu = np.unique(np.r_[np.r_[-.0819, np.linspace(-.0806, -.070, 5)], np.linspace(-.066, .20, 30 if q > .7 else 15), np.linspace(.203, .2185, 6 if q > .7 else 3)])
    H = pch(V([-.082, -.075, -.05, -.02, .01, .035, .055, .08, .11, .145, .18, .205, .218, .223]), V([.088, .0915, .0900, .0855, .0835, .0850, .0895, .0830, .0730, .0635, .0585, .0520, .0400, .028]), zu); rim = pch(V([-.082, -.070, -.05, -.02, .02, .045, .060, .066, .23]), V([.0005, .0145, .0265, .0315, .0320, .0265, .0150, .0, .0]), zu); rim = np.where(zu > .064, 0, np.maximum(rim, .0))
    wO, wI = np.maximum(pch(zs, wo, zu), .001) - .002, np.maximum(pch(zs, wi, zu), .001) - .002; lift = .013 * smooth(.13, .222, zu) ** 1.3 + .003 * smooth(-.05, -.082, zu); u = np.linspace(0, 1, m + 1)[:, None]
    def flank(w, sg):
        p0 = np.stack([w, .0235 + lift], 1); r = np.stack([rim, H], 1); back = (rim > 1e-4)[:, None]; p1 = np.stack([w * 1.05, .0235 + lift + .52 * (H - .0235 - lift)], 1); p2 = np.where(back, np.stack([rim * 1.02 + .0045, H - .020], 1), np.stack([w * .62, H + .0010], 1)); G = p0 * (1 - u[:, :, None] * 1) ** 3 + 0 if False else None
        G = [(1 - t) ** 3 * p0 + 3 * t * (1 - t) ** 2 * p1 + 3 * t * t * (1 - t) * p2 + t ** 3 * r for t in np.linspace(0, 1, m + 1)]; return [W(zu, sg * g[:, 0], g[:, 1]) for g in G]
    uvof = lambda G, sg: [np.stack([zu + .5, np.full(len(zu), .3 + sg * .2 + i * .009)], 1) for i in range(len(G))]
    for w, sg in ((wO, 1), (wI, -1)):
        G = flank(w, sg); k.grid(G, LEATHER, flip=(o * sg) < 0, uv=uvof(G, sg), crease=50); sel = rim > 1e-4; R = G[-1][sel]; zr = zu[sel]
        roll = [R, W(zr, sg * np.maximum(rim[sel] - .0035, 0), H[sel] + .0012), W(zr, sg * np.maximum(rim[sel] - .0065, 0), H[sel] - .003), W(zr, sg * np.maximum(rim[sel] - .0055, 0), H[sel] - .020), W(zr, sg * np.maximum(rim[sel] - .002, 0), H[sel] - .050)]; k.grid(roll, ACCENT, flip=(o * sg) < 0, crease=70)
    top = lambda z: np.interp(z, zu, H)
    # throat: tongue, eyestays and laces
    tz = np.linspace(.030, .118, 12); tx = np.linspace(-1, 1, 7); tongue = [W(np.full(7, z), x_ * .0195, top(z) + .0045 - .006 * np.abs(tx) ** 2 + (.016 * smooth(.055, .030, z)) - .002 * smooth(.10, .118, z)) for z, x_ in ((z, tx) for z in tz)]; k.grid(tongue, LEATHER, flip=o > 0, uv=[np.stack([tx * .02 + 2, np.full(7, z + 2)], 1) for z in tz], crease=60)
    for sg in (1, -1):
        y0 = [W(z, sg * x, top(z) - 18 * (x - .010) ** 2 * (1 if x > .01 else 0) + h) for z, x, h in ()]
        stay = [W(np.linspace(.046, .121, 10), sg * np.full(10, x), top(np.linspace(.046, .121, 10)) + h) for x, h in ((.0105, .0012), (.0112, .0034), (.0225, -.0012), (.0250, -.0032), (.0252, -.0062))]; k.grid(stay, LEATHER, flip=(o * sg) > 0, uv=[np.stack([np.linspace(0, .075, 10) + 3, np.full(10, i * .006 + 3)], 1) for i in range(5)], crease=45)
    for i in range(6): z = .052 + i * .0125; j = (z, z + .003); k.tube([W(j[0], -.0165, top(z) + .0010), W(j[0], -.010, top(z) + .0056), W(z, 0, top(z) + .0078), W(j[1], .010, top(z) + .0056), W(j[1], .0165, top(z) + .0010)], [.0017, .0023, .0024, .0023, .0017], LACE, 6, 8)
    for sg in (1, -1): k.tube([W(.047, 0, top(.047) + .010), W(.050, sg * .012, top(.05) + .015), W(.040, sg * .026, top(.05) + .008), W(.043, sg * .022, top(.05) + .003), W(.048, 0, top(.05) + .009)], .0019, LACE, 6, 14); k.tube([W(.048, 0, top(.05) + .010), W(.060, sg * .016, top(.06) + .010), W(.070, sg * .030, top(.07) - .006), W(.072, sg * .038, top(.07) - .026)], .0018, LACE, 6, 10)
    # heel counter in teal and a rolled tab
    g0, g1 = flank(wO, 1), flank(wI, -1); sel = zu < -.046
    for G, sg in ((g0, 1), (g1, -1)): rows = [r[sel] + (r[sel] - W(-.02, 0, .05)) * .018 for r in G[m // 3:-1]]; k.grid([G[m // 3][sel]] + rows + [G[-2][sel]], ACCENT, flip=(o * sg) < 0, uv=[np.stack([zu[sel] + 5, np.full(sel.sum(), 5 + i * .01)], 1) for i in range(len(rows) + 2)], crease=45)
    # stitching along the toe cap, the eyestays and the collar
    if q > .7:
        def dash(p, nn, count, L=.0026, r=.00036):
            d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; t = (np.arange(count) + .5) / count * d[-1]; at = lambda t, X: np.stack([np.interp(t, d, X[:, j]) for j in range(3)], 1); P0, P1, N = at(t - L / 2, p), at(t + L / 2, p), unit(at(t, nn)); B = unit(np.cross(P1 - P0, N)) * r; q4 = np.stack([P0 - B, P0 + B, P1 + B, P1 - B], 1) + N[:, None] * .0004; k.add(q4.reshape(-1, 3), np.concatenate([np.stack([np.arange(count) * 4 + j for j in t3], 1) for t3 in ((0, 1, 2), (0, 2, 3))]), THREAD, 80)
        def on(G, zq, r):       # a point on a flank at length zq and height row r
            G = np.array(G); i = np.clip(np.searchsorted(zu, zq) - 1, 0, len(zu) - 2); f_ = ((zq - zu[i]) / (zu[i + 1] - zu[i]))[:, None]; r = np.asarray(r, float) * m; j = np.clip(r.astype(int), 0, m - 1); g = (r - j)[:, None]; return (G[j, i] * (1 - f_) + G[j, i + 1] * f_) * (1 - g) + (G[j + 1, i] * (1 - f_) + G[j + 1, i + 1] * f_) * g
        for G in (flank(wO, 1), flank(wI, -1)):
            cen = W(.06, 0, .03); t = np.linspace(0, 1, 40)
            for zq, rr in ((.128 + .030 * (1 - t) ** 2, .10 + .88 * t), (.131 + .030 * (1 - t) ** 2, .10 + .88 * t), (-.040 + .165 * t, .60 + .22 * np.sin(t * 2.4)), (-.040 + .165 * t, .57 + .22 * np.sin(t * 2.4)), (-.044 + 0 * t, .3 + .62 * t)): p = on(G, zq, rr); dash(p, p - W(zq, 0, .035), 34)
    k_shoe, k = k, Kit(q)
    # sock
    from mathutils import Vector; from mathutils.bvhtree import BVHTree; skin_ = BVHTree.FromPolygons(b.v.tolist(), b.quads.tolist())
    n2 = k.seg(28); an = lambda y, w, d, z: (lambda c: np.stack([W(c[:, 1] + z, c[:, 0], 0)[:, 0], np.full(n2, y), W(c[:, 1] + z, c[:, 0], 0)[:, 2]], 1))(oval(n2, w, d, 2.1, .5)); u_ = np.unique(b.quads); vs = b.v[u_]; leg = vs[(vs[:, 0] * o > 0) & (vs[:, 1] < .25)]; rows = []; uv = []
    for y in ([.045, .070, .09, .11, .13, .148, .160, .1625, .1605, .148] if q > .7 else [.03, .06, .09, .125, .160, .162, .15]):
        L = leg[np.abs(leg[:, 1] - (.150 if y > .14 else y)) < .013]; loc = np.stack([(L - base) @ out, (L - base) @ f], 1); loc = loc[loc[:, 1] < .075]; lo, hi = loc.min(0), loc.max(0); c = (lo + hi) / 2; w, d = (hi - lo) / 2 + .0034 + (.0012 if .14 < y < .1605 else 0) - (.0036 if len(rows) > (7 if q > .7 else 5) else 0)
        if y < .125: k_ = smooth(.03, .125, y); c = V([c[0], (c[1] - .012) * k_ - .012 * (1 - k_)]); w, d = min(w, .026 + .010 * k_), min(d, .030 + .014 * k_)          # inside the shoe
        r = an(y, w, d, 0); r = r + out * c[0] + f * c[1]
        if y > .10:            # above the shoe it follows the ankle itself
            K_ = b.at("lowerleg02" + s) * 1.; mid = a + (K_ - a) * np.clip((y - a[1]) / (K_[1] - a[1]), 0, 1); mid[1] = y; ang = np.arange(n2) / n2 * TAU; dirs = np.outer(np.cos(ang), out) + np.outer(np.sin(ang), f); hit = [skin_.ray_cast(Vector(mid), Vector(q_), .09)[3] for q_ in dirs]; rad = np.minimum(V([h_ if h_ else .045 for h_ in hit]), .050); rad = (rad * 2 + np.roll(rad, 1) + np.roll(rad, -1)) / 4 + (.0030 + (.0012 if .14 < y < .1605 or y == .1605 and len(rows) < 7 else 0) if len(rows) <= (7 if q > .7 else 5) else .0004); r = mid + dirs * rad[:, None]
            if y < .125: r = (r + rows[-1]) / 2 * V([1, 0, 1]) + V([0, y, 0])
        rows.append(r); uv.append(np.stack([np.arange(n2) / n2 * .22 + 7, np.full(n2, y + 7)], 1))
    k.grid(rows, SOCK, True, o > 0, uv=uv, crease=70); return k_shoe, k


def gear_weights(b, p, m, which):
    w = np.zeros((len(p), len(BONES)))
    if which == "head": w[:, IDX["head"]] = 1
    else:
        s = which; t = b.at("toe" + s); a = b.at("foot" + s); bend = smooth(t[2] - .022, t[2] + .022, p[:, 2]) * (p[:, 1] < .09); up = smooth(.075, .135, p[:, 1]) * (m == SOCK); w[:, IDX["toe" + s]] = bend * .8; w[:, IDX["lowerleg02" + s]] = up; w[:, IDX["foot" + s]] = 1 - bend * .8 - up; w = np.clip(w, 0, 1); w /= w.sum(1, keepdims=True)
    return w


# ------------------------------------------------------------------ hair: short back and sides under the cap
def hair(b, C, count=900, q=1.0):
    from mathutils.bvhtree import BVHTree
    v, f = b.v, np.concatenate([b.quads[:, [0, 1, 2]], b.quads[:, [0, 2, 3]]]); hd = b.w[:, [IDX["head"], IDX["neck03"], IDX["neck02"]]].sum(1); f = f[(hd[f] > .6).all(1)]; g = np.random.default_rng(3); c = v[f].mean(1); n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); ar = np.linalg.norm(n, axis=1); n /= ar[:, None]
    d = c - C.c; az = np.arctan2(d[:, 0], d[:, 2]); el = np.arctan2(d[:, 1], np.hypot(d[:, 0], d[:, 2])); aa = np.abs(az)
    # hairline: across the nape, up behind the ear, sideburn in front of it
    line = np.where(aa > 2.25, -.47 - .025 * np.cos((aa - np.pi) * 3), np.where(aa > 1.78, -.485 + (2.25 - aa) * 1.12, np.where(aa > 1.52, .10, np.where(aa > 1.30, -.06, .30)))); ear = (np.abs(c[:, 0]) > .0765) & (c[:, 1] < 1.70) & (c[:, 1] > 1.625) & (aa > 1.2) & (aa < 2.2)
    ok = (el > line + .10) & (el < C.hem(az) + .16 + .42 * np.sqrt(np.clip(1 - ((aa - np.pi) / .47) ** 2, 0, 1))) & ~ear & (aa > 1.28) & (n * d).sum(1).__gt__(0); mask = (line, el, aa)
    F, A = f[ok], ar[ok]; A = A * (.25 + .75 * smooth(.10, .26, el[ok] - line[ok])); pick = g.choice(len(F), int(count), p=A / A.sum()); r = g.random((len(pick), 2)); r[r.sum(1) > 1] = 1 - r[r.sum(1) > 1]; root = v[F[pick, 0]] * (1 - r.sum(1))[:, None] + v[F[pick, 1]] * r[:, :1] + v[F[pick, 2]] * r[:, 1:]; N = n[ok][pick]; az_, el_ = az[ok][pick], el[ok][pick]; ln = line[ok][pick]
    down = V([0, -1., 0]) - N * (N @ V([0, -1., 0]))[:, None]; down = unit(down); side = unit(np.cross(N, down)); mid = np.sign(az_) * np.where(np.abs(az_) > 2.4, 1, -1); swirl = g.normal(0, .22, len(pick)); D = unit(down + side * swirl[:, None]); X = unit(np.cross(D, N)); long = (.0030 + .0150 * np.clip((el_ - ln - .06) / .40, 0, 1)) * g.uniform(.75, 1.25, len(pick)); wide = g.uniform(.0034, .0062, len(pick)) * (.42 + .60 * np.clip((el_ - ln) / .34, 0, 1)); lay = g.uniform(.0006, .0030, len(pick)); P, Fs, UV, W = [], [], [], []
    seg = [0, .5, 1] if q > .7 else [0, 1]; tree = BVHTree.FromPolygons(v.tolist(), f.tolist()); wt = b.w[F[pick, 0]]; cell = g.integers(0, 4, len(pick)); Nn = []
    for i in range(len(pick)):
        o = len(P)
        for j, t in enumerate(seg):
            p = root[i] + D[i] * long[i] * t; h, hn, _, _ = tree.find_nearest(tuple(p)); h, hn = V(h), V(hn); p = h + hn * (lay[i] * (.35 + t) + .0014 * t)
            for sgn, uu in ((-1, 0), (1, 1)): P.append(p + X[i] * sgn * wide[i] / 2 * (1 - .25 * t)); UV.append(((cell[i] + .04 + .92 * uu) / 4, 1 - t)); W.append(wt[i]); Nn.append(unit(hn + X[i] * sgn * .25))
        for j in range(len(seg) - 1): k = o + j * 2; Fs += [[k, k + 1, k + 3], [k, k + 3, k + 2]]
    return V(P), V(Fs), V(UV), V(W), V(Nn), mask


if __name__ == "__main__":
    import show, bpy; b = Body(); show.clear(); show.stage((900, 900), samples=24); v, w, t, tu, tag = skin_parts(b); print("skin tris", len(t)); show.mesh("skin", v, t, (.62, .42, .32), .5)
    COL = {TWILL: (.018, .030, .062), UNDER: (.013, .021, .045), LEATHER: (.80, .79, .76), SOLE: (.70, .68, .62), SOCK: (.82, .82, .80), LACE: (.85, .85, .83), ACCENT: (.05, .25, .26), LENS: (.01, .01, .012), FRAME: (.02, .013, .01), BRASS: (.7, .5, .2), THREAD: (.10, .14, .22)}
    k, C = cap(b)
    for nme, kk in (("cap", k), ("gl", glasses(b)), ("shL", shoe(b, ".L")[0]), ("shR", shoe(b, ".R")[0])):
        m = kk.mesh(); print(nme, len(m["f"]))
        for i in np.unique(m["m"]): fs = m["f"][m["m"][m["f"][:, 0]] == i]; show.mesh(nme + str(i), m["p"], fs, COL[i], .2 if i in (LENS, BRASS) else .75)
    P, F, *_ = hair(b, C); show.mesh("hair", P, F, (.02, .014, .010), .5); print("hair", len(F))
    H = V([0, 1.66, .04]); FT = V([.2, .05, .06])
    for n, e, l, f in (("back", [0, .08, -.62], H, 32), ("quarter", [-.40, .10, -.48], H, 32), ("side", [.62, .02, 0], H, 32), ("face", [.28, .02, .60], H, 32), ("shoe", [.38, .22, .16], FT, 40), ("shoeb", [.10, .16, -.42], FT, 40)): show.shoot(f"{OUT}/g_{n}.png", V(l) + V(e), l, f)
