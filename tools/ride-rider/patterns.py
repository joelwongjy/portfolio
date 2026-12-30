"""Sewing patterns drafted in metres, triangulated at any spacing, with matched seams."""
import numpy as np
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt


def bez(a, b, c, d, n=60):
    t = np.linspace(0, 1, n)[:, None]; a, b, c, d = map(np.array, (a, b, c, d))
    return a * (1 - t) ** 3 + 3 * b * t * (1 - t) ** 2 + 3 * c * t * t * (1 - t) + d * t ** 3
def line(a, b, n=2): t = np.linspace(0, 1, n)[:, None]; return np.array(a) * (1 - t) + np.array(b) * t
def length(p): return np.linalg.norm(np.diff(p, axis=0), axis=1).sum()
def along(p, n):
    """n+1 points at equal arc length."""
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; t = np.linspace(0, s[-1], n + 1)
    return np.stack([np.interp(t, s, p[:, 0]), np.interp(t, s, p[:, 1])], 1)


class Piece:
    """edges: ordered (name, curve) running counter-clockwise."""
    def __init__(self, name, edges): self.name, self.edges = name, edges
    def flip(self, name): return Piece(name, [(n, (c * [-1, 1])[::-1]) for n, c in self.edges[::-1]])


def triangulate(piece, counts, h):
    pts, marks = [], {}
    for n, c in piece.edges:
        q = along(c, counts[(piece.name, n)]); marks[n] = np.arange(len(pts), len(pts) + len(q)); pts += list(q[:-1])
    m = len(pts); marks = {n: i % m for n, i in marks.items()}; B = np.array(pts)
    lo, hi = B.min(0), B.max(0); g = []
    for j, y in enumerate(np.arange(lo[1], hi[1], h * .866)):
        for x in np.arange(lo[0] + (j % 2) * h / 2, hi[0], h): g.append((x, y))
    g = np.array(g); a, b = B, np.roll(B, -1, 0)
    inside = np.zeros(len(g), bool)
    for p, q in zip(a, b):
        c = (p[1] > g[:, 1]) != (q[1] > g[:, 1])
        with np.errstate(divide="ignore", invalid="ignore"): inside ^= c & (g[:, 0] < (q[0] - p[0]) * (g[:, 1] - p[1]) / (q[1] - p[1]) + p[0])
    d = np.full(len(g), 9.)
    for p, q in zip(a, b):
        e = q - p; t = np.clip(((g - p) @ e) / (e @ e), 0, 1); d = np.minimum(d, np.linalg.norm(g - p - t[:, None] * e, axis=1))
    g = g[inside & (d > h * .55)]; P = np.concatenate([B, g])
    v, _, f, *_ = delaunay_2d_cdt([Vector(p) for p in P], [(i, (i + 1) % m) for i in range(m)], [], 1, 1e-6)
    assert len(v) == len(P), (piece.name, len(v), len(P))
    F = np.array(f)
    e1, e2 = P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]; F[(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]) < 0] = F[(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]) < 0][:, ::-1]
    return P, F, marks


def together(a, b):
    """Both sides of a seam run the same way only where the back, drawn from inside, meets a front, and where a front meets a cap."""
    e = {a[1], b[1]}; return bool(e & {"sideL", "sideR", "shL", "shR", "capF"})


class Cloth:
    """Pieces plus seams ((piece, edge), (piece, edge))."""
    def __init__(self, pieces, seams, h, fine={}):
        self.pieces = {p.name: p for p in pieces}; self.seams = seams; counts = {}
        for a, b in seams:
            la, lb = (length(dict(self.pieces[p].edges)[e]) for p, e in (a, b)); n = max(2, round((la + lb) / 2 / h)); counts[a] = counts[b] = n
        for p in pieces:
            for e, c in p.edges: counts.setdefault((p.name, e), max(1, round(length(c) / h)))
        self.uv, self.tri, self.part, self.marks, o = [], [], [], {}, 0
        for i, p in enumerate(pieces):
            P, F, M = triangulate(p, counts, h); self.uv.append(P); self.tri.append(F + o); self.part += [i] * len(P)
            for e, m in M.items(): self.marks[(p.name, e)] = m + o
            o += len(P)
        self.uv = np.concatenate(self.uv); self.tri = np.concatenate(self.tri); self.part = np.array(self.part)
        self.pairs = np.concatenate([np.stack([self.marks[a], self.marks[b][::1 if together(a, b) else -1]], 1) for a, b in seams])

    def welded(self):
        """Map every vertex to the first of its seam group."""
        r = np.arange(len(self.uv))
        def find(i):
            while r[i] != i: i = r[i]
            return i
        for a, b in self.pairs: a, b = find(a), find(b); r[max(a, b)] = min(a, b)
        return np.array([find(i) for i in range(len(r))])

    def where(self, uv, part):
        """Barycentric location of pattern points on this mesh: triangle vertex ids and weights."""
        ids = np.zeros((len(uv), 3), int); w = np.zeros((len(uv), 3)); tp = self.part[self.tri[:, 0]]
        for k in np.unique(part):
            T = self.tri[tp == k]; a, b, c = (self.uv[T[:, i]] for i in range(3)); q = np.nonzero(part == k)[0]
            det = (b - a)[:, 0] * (c - a)[:, 1] - (b - a)[:, 1] * (c - a)[:, 0]
            for s in range(0, len(q), 400):
                i = q[s:s + 400]; d = uv[i][:, None] - a[None]
                u = (d[..., 0] * (c - a)[:, 1] - d[..., 1] * (c - a)[:, 0]) / det; v = ((b - a)[:, 0] * d[..., 1] - (b - a)[:, 1] * d[..., 0]) / det
                m = np.minimum(np.minimum(u, v), 1 - u - v); j = m.argmax(1); r = np.arange(len(i))
                ids[i] = T[j]; w[i] = np.stack([1 - u[r, j] - v[r, j], u[r, j], v[r, j]], 1)
        return ids, w


# ---------------------------------------------------------------- the camp shirt
def shirt_pieces():
    W, L = .334, .78                                          # quarter chest and back length
    arm = lambda depth: bez((W, .488), (W - .070, .488), (.232 - depth, .57), (.246, .712))
    back = [("hem", line((-W + .004, -.012), (W - .004, -.012))), ("sideR", line((W - .004, -.012), (W, .488))), ("armR", arm(.0)),
            ("shR", line((.246, .712), (.077, .752))), ("neck", bez((.077, .752), (.052, .735), (-.052, .735), (-.077, .752))),
            ("shL", line((-.077, .752), (-.246, .712))), ("armL", (arm(.0) * [-1, 1])[::-1]), ("sideL", line((-W, .488), (-W + .004, -.012)))]
    # a front half, wearer's left, x from the centre front outwards
    f = [("hem", line((0, -.018), (W - .004, -.012))), ("side", line((W - .004, -.012), (W, .488))), ("arm", arm(.018)), ("sh", line((.246, .712), (.077, .752))),
         ("neck", bez((.077, .752), (.074, .69), (.045, .655), (0, .565))), ("cf", line((0, .565), (0, -.018)))]
    front = Piece("frontL", f); size = length(arm(0)) + length(arm(.018))
    def sleeve(k):
        w = .205 * k; top = .130
        cap = np.concatenate([bez((w, 0), (w * .62, .004), (w * .52, top), (0, top)), bez((0, top), (-w * .52, top), (-w * .66, .012), (-w, 0))[1:]]); return w, cap
    k = 1.0
    for _ in range(30): k *= size / length(sleeve(k)[1])
    w, cap = sleeve(k); n = len(cap) // 2; hw = w * .735; print("sleeve half width", w, "armhole", size)
    # +x half goes to the front, -x half to the back
    slv = Piece("sleeveL", [("hem", line((-hw, -.138), (hw, -.138))), ("underF", line((hw, -.138), (w, 0))), ("capF", cap[:n + 1]), ("capB", cap[n:]), ("underB", line((-w, 0), (-hw, -.138)))])
    pieces = [Piece("back", back), front, front.flip("frontR"), slv, slv.flip("sleeveR")]
    seams = [(("back", "sideL"), ("frontR", "side")), (("back", "sideR"), ("frontL", "side")), (("back", "shL"), ("frontR", "sh")), (("back", "shR"), ("frontL", "sh")), (("frontL", "cf"), ("frontR", "cf"))]
    return pieces, seams


def shirt(h):
    pieces, seams = shirt_pieces()
    # Seen from outside the wearer's left is at +x on the front pieces; the back is drawn seen from inside, so its +x is the wearer's left too.
    seams = seams + [(("sleeveL", "underF"), ("sleeveL", "underB")), (("sleeveR", "underF"), ("sleeveR", "underB")),
        (("sleeveL", "capF"), ("frontL", "arm")), (("sleeveL", "capB"), ("back", "armR")), (("sleeveR", "capF"), ("frontR", "arm")), (("sleeveR", "capB"), ("back", "armL"))]
    return Cloth(pieces, seams, h)


# ---------------------------------------------------------------- chino shorts
def shorts(h):
    CR, HEM = .775, .535                                       # crotch and hem heights; nine inch inseam
    out_f = np.concatenate([bez((-.146, HEM), (-.147, .66), (-.146, .76), (-.144, .85)), bez((-.144, .85), (-.143, .91), (-.128, .96), (-.120, 1.005))[1:]])
    out_b = np.concatenate([bez((-.158, HEM), (-.160, .66), (-.162, .76), (-.161, .85)), bez((-.161, .85), (-.160, .91), (-.146, .96), (-.138, 1.005))[1:]])
    in_f = bez((.152, CR), (.139, .71), (.133, .63), (.130, HEM)); in_b = bez((.210, CR - .006), (.186, .71), (.166, .63), (.158, HEM))
    cf = np.concatenate([line((.112, 1.005), (.126, .875), 20), bez((.126, .875), (.127, .815), (.132, .785), (.152, CR))[1:]])
    cb = np.concatenate([line((.058, 1.060), (.108, .885), 20), bez((.108, .885), (.122, .810), (.145, .772), (.210, CR - .006))[1:]])
    f = Piece("frontR", [("hem", line((-.146, HEM), (.130, HEM))), ("in", in_f[::-1]), ("rise", cf[::-1]), ("waist", line((.112, 1.005), (-.120, 1.005))), ("out", out_f[::-1])])
    b = Piece("backL", [("hem", line((-.158, HEM), (.158, HEM))), ("in", in_b[::-1]), ("rise", cb[::-1]), ("waist", line((.058, 1.060), (-.138, 1.005))), ("out", out_b[::-1])])
    fl, br = f.flip("frontL"), b.flip("backR"); seams = [(("frontR", "rise"), ("frontL", "rise")), (("backL", "rise"), ("backR", "rise"))]
    for s in "LR": seams += [((f"front{s}", "out"), (f"back{s}", "out")), ((f"front{s}", "in"), (f"back{s}", "in"))]
    return Cloth([f, fl, b, br], seams, h)


GARMENT = {"shirt": shirt, "shorts": shorts}
