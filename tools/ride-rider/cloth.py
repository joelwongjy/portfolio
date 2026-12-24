"""The game's clothes: every pattern piece remeshed, placed on each simulated pose, with collar, placket, pockets, hems and buttons built on the cloth itself.
Output per pose is a position and normal already pulled back through the skeleton, so the game only adds a blend of offsets before skinning."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from poses import *
from patterns import *
POSES = ["sit", "leanL", "leanR", "rush", "brake", "wave", "stand", "reach"]
TEAL, KHAKI, BUTTON, INNER = 0, 1, 2, 3
unit = lambda a: a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-12)


class Drape:
    """A simulated garment, sampled anywhere on its pattern in every pose."""
    def __init__(s, what):
        s.what = what; s.pos, s.nor = {}, {}; z0 = np.load(f"{OUT}/{what}_rest.npz"); s.c = GARMENT[what](float(z0["h"])); s.weld = s.c.welded(); g = np.unique(s.weld, return_inverse=True)[1]; tri = s.c.tri; f = g[tri]; n = g.max() + 1; s.names = list(s.c.pieces)
        E = np.unique(np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), axis=1), axis=0); deg = np.maximum(np.bincount(E.ravel(), minlength=n), 1)[:, None]
        for p in POSES + ["rest"]:
            q = dict(wave="sit", reach="stand").get(p, p) if what == "shorts" else p; x = np.load(f"{OUT}/{what}_{q}.npz")["x"][-1].astype(float); x = np.stack([np.bincount(g, x[:, j]) for j in range(3)], 1) / np.bincount(g)[:, None]
            for k in (.45, -.46, .4, -.41):           # takes the solver's grain off, leaves the folds
                a = np.zeros_like(x); np.add.at(a, E[:, 0], x[E[:, 1]]); np.add.at(a, E[:, 1], x[E[:, 0]]); x = x + k * (a / deg - x)
            m = np.zeros_like(x); c = np.cross(x[f[:, 1]] - x[f[:, 0]], x[f[:, 2]] - x[f[:, 0]]); [np.add.at(m, f[:, k], c) for k in range(3)]; s.pos[p], s.nor[p] = x[g], unit(m)[g]
        # which side of each piece is out: patterns of the back are drawn from inside
        b = Body(); s.b = b
    def at(s, uv, part): return s.c.where(np.asarray(uv, float), np.asarray(part, int))
    def eval(s, w, pose, h=0., out=None): ids, k = w; p = np.einsum("ij,ijk->ik", k, s.pos[pose][ids]); n = unit(np.einsum("ij,ijk->ik", k, s.nor[pose][ids])); return p + n * np.reshape(h, (-1, 1)), n


class Build:
    """Collects vertices as pattern location plus height off the cloth, or as points hung from two locations."""
    def __init__(s, d): s.d = d; s.W = []; s.H = []; s.UV = []; s.M = []; s.F = []; s.S = []; s.X = []; s.n = 0; s.meet = {}; s.row = {}
    def add(s, uv, part, h, tri, mat, tex=None, slide=None, up=None):
        """slide: metres to carry the point on past the pattern's edge, along the direction from `up` (another pattern point) to it."""
        uv = np.asarray(uv, float); part = np.broadcast_to(part, len(uv)).astype(int); s.W.append(s.d.at(uv, part)); s.X.append((np.zeros(len(uv)), s.W[-1]) if slide is None else (np.broadcast_to(slide, len(uv)).astype(float), s.d.at(up, part)))
        s.H.append(np.broadcast_to(h, len(uv)).astype(float)); s.UV.append(uv if tex is None else tex); s.M.append(np.full(len(uv), mat)); s.F.append(np.asarray(tri) + s.n); s.S.append(part); s.n += len(uv)
    def pose(s, p):
        P = []
        for q, (w, h, (sl, w2)) in enumerate(zip(s.W, s.H, s.X)):
            a, n = s.d.eval(w, p, h); b, _ = s.d.eval(w2, p, 0.); t = unit(a - b - n * ((a - b) * n).sum(1)[:, None]) if np.abs(sl).max() > 0 else np.zeros_like(a)
            if q in s.row:     # the stand rises evenly: its direction is smoothed along the neck, held where back meets front
                m, end = s.row[q]; g = t.reshape(-1, m, 3); z = g.copy()
                for _ in range(10): g = np.pad(g, ((0, 0), (1, 1), (0, 0)), mode="edge"); g = (g[:, :-2] + g[:, 1:-1] * 2 + g[:, 2:]) / 4; g[:, end] = z[:, end]
                t = unit(g.reshape(-1, 3))
            P.append(a + t * sl[:, None])
        P = np.concatenate(P)
        if len(s.meet) == 2: i, j = s.meet.values(); P[i] = P[j] = (P[i] + P[j]) / 2     # the two halves of the collar are one cloth at the back
        return P


def sheet(b, h, mats, out):
    """The panels themselves at the game's resolution."""
    c = GARMENT[b.d.what](h); b.add(c.uv, c.part, 0., c.tri, mats); return c


def strip(rows):
    m, n = len(rows), len(rows[0]); i, j = np.meshgrid(np.arange(m - 1), np.arange(n - 1), indexing="ij"); i, j = i.ravel(), j.ravel(); a, e, c, d = i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j; return np.concatenate([np.stack([a, e, c], 1), np.stack([a, c, d], 1)])


# ------------------------------------------------------------------ where each piece sits on the sheet, metres from the lower left
SHEET = 1.58
SPOT = dict(back=(.345, .80), frontL=(.70, .80), frontR=(1.385, .80), backL=(.18, -.27), backR=(.56, -.27), frontR_=(.92, -.27), frontL_=(1.25, -.27), sleeveL=(.25, 1.455), sleeveR=(.75, 1.455))
SPOT = {k: (x, y + (.01 if y < 0 else 0)) for k, (x, y) in SPOT.items()}


def spots(what, c):
    out = []; y0 = 0
    for n, p in c.pieces.items():
        m = np.concatenate([q for _, q in p.edges]); lo, hi = m.min(0), m.max(0); out.append((n, lo, hi))
    x, res = .006, {}
    if what == "shirt":
        for n, lo, hi in out[:3]: res[n] = np.array([x, .006]) - lo; x += hi[0] - lo[0] + .008
        x = .006
        for n, lo, hi in out[3:]: res[n] = np.array([x, 1.32]) - lo; x += hi[0] - lo[0] + .008
    else:
        for n, lo, hi in out: res[n] = np.array([x, .787]) - lo; x += hi[0] - lo[0] + .008
    assert x < SHEET, x
    return np.array([res[n] for n in c.pieces])


def sides(d):
    """+1 where a piece's drawn side faces out."""
    from mathutils.bvhtree import BVHTree
    b = d.b; q = np.concatenate([b.quads[:, [0, 1, 2]], b.quads[:, [0, 2, 3]]]); t = BVHTree.FromPolygons(b.v.tolist(), q.tolist()); g = np.random.default_rng(1); out = []; x = d.pos["rest"]; f = d.c.tri; c = x[f].mean(1); n = np.cross(x[f[:, 1]] - x[f[:, 0]], x[f[:, 2]] - x[f[:, 0]]); pt = d.c.part[f[:, 0]]
    for k in range(len(d.names)): i = g.choice(np.nonzero(pt == k)[0], 300); out.append(np.sign(sum((c[j] - np.array(t.find_nearest(tuple(c[j]))[0])) @ n[j] / np.linalg.norm(n[j]) for j in i)))
    return np.array(out)


def fix_normals(d):
    """Redo the vertex normals with every piece facing out."""
    s = d.side = sides(d); c = d.c; f = c.tri.copy(); r = s[c.part[f[:, 0]]] < 0; f[r] = f[r][:, ::-1]; d.tri = f; g = np.unique(d.weld, return_inverse=True)[1]; q = g[f]; print(d.what, dict(zip(d.names, s)))
    for p, x in d.pos.items(): m = np.zeros((g.max() + 1, 3)); n = np.cross(x[f[:, 1]] - x[f[:, 0]], x[f[:, 2]] - x[f[:, 0]]); [np.add.at(m, q[:, k], n) for k in range(3)]; d.nor[p] = unit(m)[g]


def edge(c, piece, name, n): return along(dict(c.pieces[piece].edges)[name], n)
def inward(p, poly):
    """Unit normals of a curve on the pattern, pointing into the piece."""
    t = unit(np.gradient(p, axis=0)); n = np.stack([-t[:, 1], t[:, 0]], 1); m = p[len(p) // 2] + n[len(p) // 2] * .004; a, b = poly, np.roll(poly, -1, 0); c = (a[:, 1] > m[1]) != (b[:, 1] > m[1]); a, b = a[c], b[c]; ins = ((b[:, 0] - a[:, 0]) * (m[1] - a[:, 1]) / (b[:, 1] - a[:, 1]) + a[:, 0] > m[0]).sum() % 2; return n if ins else -n


def dress(d, h, fine=1.):
    """All the vertices of one garment."""
    c = d.c; b = Build(d); id_ = {n: i for i, n in enumerate(d.names)}; of = spots(d.what, c); base = TEAL if d.what == "shirt" else KHAKI; poly = {n: np.concatenate([q[:-1] for _, q in p.edges]) for n, p in c.pieces.items()}
    g = GARMENT[d.what](h); f = g.tri.copy(); r = d.side[g.part[f[:, 0]]] < 0; f[r] = f[r][:, ::-1]; b.add(g.uv, g.part, 0., f, base, g.uv + of[g.part]); d.sheet = (len(g.uv), g)
    def put(part, rows, hs, mat, flip=False, ring=None, tex=None):
        """rows of pattern points on one piece with heights."""
        k = id_[part]; t = strip(rows); m = len(rows[0]); u = np.concatenate(rows); q = u[t]; ccw = np.cross(np.pad(q[:, 1] - q[:, 0], ((0, 0), (0, 1))), np.pad(q[:, 2] - q[:, 0], ((0, 0), (0, 1))))[:, 2].sum() > 0; t = t[:, ::-1] if (ccw != (d.side[k] > 0)) != flip else t; b.add(u, k, np.repeat(hs, m) if np.ndim(hs[0]) == 0 else np.concatenate(hs), t, mat, u + of[k] if tex is None else tex)
    step = max(h, .009) * 1.15
    # hems are turned under, which gives the edge its thickness
    for n in d.names:
        for e, _ in c.pieces[n].edges:
            if e != "hem": continue
            p = edge(c, n, "hem", max(4, int(length(dict(c.pieces[n].edges)["hem"]) / step))); q = inward(p, poly[n]); a = unit(p[-1] - p[0]); w = a[0] * q[len(q) // 2][1] - a[1] * q[len(q) // 2][0] > 0; wid = .020 if d.what == "shirt" else .030
            put(n, [p + q * .0002, p, p + q * .0006, p + q * wid], [.0007, -.0004, -.0022, -.0024], INNER, flip=True)
    if d.what == "shorts": return b
    # ---- camp collar: one curve from the left lapel round the neck to the right one
    wR = lambda t: t
    def side(o, n_front, n_back):          # half the neck, from the centre back out to the centre front, wearer's side o
        fr, bk = "front" + o, "back"; sg = 1 if o == "L" else -1; N1, N2 = int(12 * fine) + 2, int(20 * fine) + 4
        B = dict(c.pieces["back"].edges)["neck"]; B = along(B, 80); B = B[np.argsort(sg * B[:, 0])]; B = B[sg * B[:, 0] >= -1e-6]; B = along(B, N1); F_ = along(dict(c.pieces[fr].edges)["neck"], 80); F_ = F_[np.argsort(-F_[:, 1])]; F_ = along(F_, N2)
        nb, nf = inward(B, poly["back"]), inward(F_, poly[fr]); nb[0] = [0, -1]; sb = unit(np.array([sg * .162, -.048])); xs = np.sign(F_[len(F_) // 3, 0]) or 1; sf = unit(np.array([xs * .162, -.048]))
        db = np.r_[0, np.cumsum(np.linalg.norm(np.diff(B, axis=0), axis=1))]; df = np.r_[0, np.cumsum(np.linalg.norm(np.diff(F_, axis=0), axis=1))]; kb = np.clip(1 - (db[-1] - db) / .075, 0, 1)[:, None] ** 1.5; kf = np.clip(1 - df / .06, 0, 1)[:, None]; nb = unit(nb * (1 - kb) + sb * kb); nf = unit(nf * (1 - kf) + sf * kf); return B, nb, db, F_, nf, df, sg, fr
    for o in "LR":
        B, nb, db, F_, nf, df, sg, fr = side(o, 0, 0); L = df[-1]; stop = .60 * L; m = df <= stop
        Fc = np.concatenate([F_[m], [np.stack([np.interp(stop, df, F_[:, j]) for j in (0, 1)])]]); nc = np.concatenate([nf[m], [unit(np.stack([np.interp(stop, df, nf[:, j]) for j in (0, 1)]))]]); dc = np.r_[df[m], stop]
        wide_b = np.full(len(B), .062) + .004 * (db / db[-1]) ** 2; k = np.clip(dc / stop, 0, 1); wide_f = .066 + .016 * k ** 2; lean = (k ** 3 * .022)[:, None] * unit(np.gradient(Fc, axis=0))           # the points reach forward
        prof = [(0., -.0010, .006, 0), (0., -.0014, 0, .013), (0., .0004, 0, .0225), (0., .0036, 0, .0230), (0., .0064, 0, .013), (.0, .0078, .002, 0), (.35, .0068, 0, 0), (.72, .0056, 0, 0), (.985, .0046, 0, 0), (1., .0036, 0, 0), (.985, .0024, 0, 0), (.6, .0024, 0, 0)]
        if fine < 1: prof = [prof[i] for i in (1, 3, 5, 7, 9, 10)]
        for part, P, N, wd, ln in (("back", B, nb, wide_b, 0), (fr, Fc, nc, wide_f, lean)):
            rows, hh, sl = [], [], []
            for t, hgt, add, slide in prof: rows.append(P + N * (wd[:, None] * t + max(add, .0004)) + (ln * t if part != "back" else 0)); hh.append(np.full(len(P), hgt)); sl.append(np.full(len(P), slide))
            k_ = id_[part]; t = strip(rows); want = d.side[k_]; n = len(P); u = np.concatenate(rows); up = np.concatenate([P + N * .016] * len(rows)); e1, e2 = rows[-3][1] - rows[-3][0], rows[-2 if fine < 1 else 8][0] - rows[-3][0]
            # orient by the drawn direction of the leaf on the pattern
            i7 = 3 if fine < 1 else 7; a, q, r = rows[i7][0], rows[i7][1], rows[i7 + 1][0]; ccw = np.cross(np.r_[q - a, 0], np.r_[r - a, 0])[2] > 0; t = t if (ccw == (want > 0)) else t[:, ::-1]
            tx = np.concatenate([np.stack([np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))] * (1 if part == "back" else -1) + (.12 if part == "back" else .5), np.full(n, .2 + i * .010)], 1) for i in range(len(rows))]); tx = tx + of[id_["back"]]
            b.add(u, k_, np.concatenate(hh), t, base, tx, np.concatenate(sl), up); b.row[len(b.W) - 1] = (n, n - 1 if part == "back" else 0)
            if part == "back": b.meet[o] = np.arange(len(rows)) * n + b.n - len(u)
            if part != "back":             # close the end of the collar
                idx = [i * n + n - 1 for i in range(len(rows))]; b0 = b.n - len(u); mid = len(rows) // 2; e = np.array([[idx[i], idx[i + 1], idx[-1]] for i in range(5 if fine >= 1 else 2, len(rows) - 2)]) + b0; b.F[-1] = np.concatenate([b.F[-1], e, e[:, ::-1]])
        # lapel: the front edge turned back
        s0 = stop * .97; q = np.linspace(s0, L * .999, int(12 * fine) + 3); P = np.stack([np.interp(q, df, F_[:, j]) for j in (0, 1)], 1); N = unit(np.stack([np.interp(q, df, nf[:, j]) for j in (0, 1)], 1)); k = (q - s0) / (L - s0); wd = .070 * np.sin(np.clip(1 - k, 0, 1) * np.pi / 2) ** 1.1 + .001; rows, hh = [], []; T_ = unit(np.gradient(P, axis=0))
        for t, hgt in ((.0, .0004), (0.0, .0044), (.4, .0046), (.8, .0040), (1., .0028), (.98, .0012), (.7, .0010)): rows.append(P + N * (wd * t + .0005)[:, None] - T_ * (.012 * t * (1 - k) ** 2)[:, None]); hh.append(hgt)
        kk = id_[fr]; t = strip(rows); a, q_, r = rows[2][0], rows[2][1], rows[3][0]; ccw = np.cross(np.r_[q_ - a, 0], np.r_[r - a, 0])[2] > 0; t = t if (ccw == (d.side[kk] > 0)) else t[:, ::-1]; u = np.concatenate(rows); b.add(u, kk, np.repeat(hh, len(P)), t, base, u + of[kk] + [0, -.2])
    # placket on the wearer's left, buttons down the middle
    fx = np.sign(poly["frontL"][:, 0].mean()); v = np.linspace(.563, -.017, int(44 * fine) + 6); st = lambda x: np.stack([np.full(len(v), fx * x), v], 1); rows = [st(x) for x in (.0005, .0005, .002, .028, .0300, .0300)]
    ok = d.side[id_["frontL"]]; put("frontL", rows, [-.0006, .0020, .0026, .0026, .0018, .0], TEAL)
    n = 14 if fine >= 1 else 8; a = np.arange(n + 1) / n * 2 * np.pi
    for y in (.525, .435, .345, .255, .165, .075):
        ring = lambda r: np.stack([fx * .0145 + r * np.cos(a), y + r * np.sin(a)], 1); put("frontL", [ring(r) for r in (.0060, .0062, .0055, .0046, .0040, .0001)], [.0026, .0040, .0048, .0046, .0038, .0038], BUTTON)
    # breast pocket with a turned top
    x0, x1, y0, y1 = .080, .196, .335, .470; m = 9 if fine >= 1 else 5; X = np.r_[x0, x0 + .001, np.linspace(x0 + .012, x1 - .012, m), x1 - .001, x1]; rows, hh = [], []; y = np.r_[y0, y0 + .001, np.linspace(y0 + .014, y1 - .02, m), y1 - .001, y1]
    for j, yy in enumerate(y): pt = np.clip((np.abs(X - (x0 + x1) / 2) / ((x1 - x0) / 2)), 0, 1); lift = (1 - pt) * -.014 * np.clip(1 - (yy - y0) / .03, 0, 1); rows.append(np.stack([fx * X, yy + lift], 1)); e = np.zeros(len(X)) if j == 0 else np.where((X == x0) | (X == x1), 0., .0015 + (.0030 * np.sin(np.pi * pt / 1.0 + np.pi / 2).clip(0) * np.clip((yy - y0) / (y1 - y0), 0, 1) ** 3)); hh.append(e if j < len(y) - 1 else e * .2)
    put("frontL", rows, hh, TEAL)
    return b


# ------------------------------------------------------------------ stitching, seams and puckers as a picture
def relief(shirt_, shorts_, N=2048):
    H = np.zeros((N, N)); ST = np.zeros((N, N)); px = SHEET / N; g = np.random.default_rng(2); yy, xx = np.mgrid[0:N, 0:N]; X, Y = (xx + .5) * px, (yy + .5) * px
    def sweep(p, r, fn):
        """fn(distance, along, signed side) drawn within r of a polyline."""
        s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; lo, hi = p.min(0) - r, p.max(0) + r; i0, i1 = [int(np.clip(v / px, 0, N)) for v in (lo[0], hi[0])]; j0, j1 = [int(np.clip(v / px, 0, N)) for v in (lo[1], hi[1])]; x, y = X[j0:j1, i0:i1], Y[j0:j1, i0:i1]; D = np.full(x.shape, 9.); A = np.zeros(x.shape); S_ = np.ones(x.shape)
        for a, b, s0 in zip(p[:-1], p[1:], s[:-1]):
            e = b - a; l = np.linalg.norm(e); k0, k1 = [np.clip(int((v - i0 * px) / px), 0, x.shape[1]) for v in (min(a[0], b[0]) - r, max(a[0], b[0]) + r)]; m0, m1 = [np.clip(int((v - j0 * px) / px), 0, x.shape[0]) for v in (min(a[1], b[1]) - r, max(a[1], b[1]) + r)]
            if k1 <= k0 or m1 <= m0: continue
            u, w = x[m0:m1, k0:k1] - a[0], y[m0:m1, k0:k1] - a[1]; t = np.clip((u * e[0] + w * e[1]) / (l * l), 0, 1); dd = np.hypot(u - t * e[0], w - t * e[1]); c = dd < D[m0:m1, k0:k1]; D[m0:m1, k0:k1][c] = dd[c]; A[m0:m1, k0:k1][c] = (s0 + t * l)[c]; S_[m0:m1, k0:k1][c] = np.sign(u * e[1] - w * e[0])[c]
        fn((slice(j0, j1), slice(i0, i1)), D, A, S_, s[-1])
    def stitched(p, deep=.0002, pucker=.00030):
        wob = np.interp(np.arange(0, 3, .004), np.arange(0, 3, .011), g.normal(size=273))
        def fn(w, D, A, S_, L):
            thr = np.clip((.00062 - D) / px + .5, 0, 1) * np.clip((np.abs(((A / .0036) % 1) - .5) * -.0036 + .00128) / px + .5, 0, 1); ST[w] = np.maximum(ST[w], thr); H[w] += -deep * np.exp(-(D / .0013) ** 2) + thr * .00025 + pucker * np.interp(A, np.arange(0, 3, .004), wob) * np.exp(-D / .007) * (1 - np.exp(-D / .0015))
        sweep(p, .024, fn)
    def crease(p, ridge=.0006):
        def fn(w, D, A, S_, L): H[w] += ridge * np.exp(-((D - .003) / .0026) ** 2) - .0008 * np.exp(-(D / .0009) ** 2); ST[w] = np.where(D < .0016, np.minimum(ST[w], -(1 - D / .0016) * .8), ST[w])
        sweep(p, .012, fn)
    for d in (shirt_, shorts_):
        of = spots(d.what, d.c)
        for i, (n, pc) in enumerate(d.c.pieces.items()):
            poly = np.concatenate([q[:-1] for _, q in pc.edges])
            for e, q in pc.edges:
                p = along(q, max(2, int(length(q) / .004))); m = inward(p, poly); p = p + of[i]
                if e == "hem": a = .021 if d.what == "shirt" else .031; stitched(p + m * a, .0003, .0005); crease(p + m * (a + .0035), .0003); continue
                if e == "cf":
                    if n == "frontL": stitched(p + m * .0045); stitched(p + m * .0262)
                    continue
                if e == "neck": continue
                crease(p); stitched(p + m * .0065)
                if e in ("out", "rise"): stitched(p + m * .0015)
            L = lambda *q: np.array(q) + of[i]
            if n == "back" and d.what == "shirt": q = np.stack([np.linspace(-.236, .236, 60), .628 - .012 * np.linspace(-1, 1, 60) ** 2], 1) + of[i]; crease(q, .0007); stitched(q - [0, .0062]); stitched(q + [0, .0030])
            if n == "frontL" and d.what == "shirt":
                fx = np.sign(poly[:, 0].mean()); q = along(np.array([[.080, .468], [.080, .335], [.138, .321], [.196, .335], [.196, .468]]) * [fx, 1], 90) + of[i]; k = L([fx * .138, .4])
                stitched(q + (k - q) * .045); stitched(along(np.array([[.083, .449], [.193, .449]]) * [fx, 1], 30) + of[i])
            if n.startswith("front") and d.what == "shorts":
                s = np.sign(poly[np.argmax(poly[:, 1]), 0] - 0) ; xs = -1 if n == "frontR" else 1; q = along(np.array([[.080, 1.0], [.143, .845]]) * [xs, 1], 40) + of[i]; crease(q, .0009); stitched(q + [-xs * .006, -.002]); stitched(q + [-xs * .012, -.004])
    # soft all-over crumple of washed cotton
    from numpy.fft import fft2, ifft2
    k = np.hypot(*np.meshgrid(np.fft.fftfreq(N, px), np.fft.fftfreq(N, px))); n = np.real(ifft2(fft2(g.normal(size=(N, N))) * np.exp(-((np.log(k + 1e-3) - np.log(38)) / .55) ** 2))); n /= n.std(); H += .00022 * (np.abs(n) ** .8 * np.sign(n)) * (1 - .45 * (np.arange(N)[:, None] * px > .787) * (np.arange(N)[:, None] * px < 1.31)); r = np.real(ifft2(fft2(g.normal(size=(N, N))) * np.exp(-((np.log(k + 1e-3) - np.log(15)) / .45) ** 2))); r /= r.std(); H += .00085 * (1 - np.sqrt(r ** 2 + .05)) * (1 - .5 * (np.arange(N)[:, None] * px > .787) * (np.arange(N)[:, None] * px < 1.31)); gy, gx = np.gradient(H, px); s = 1 / np.sqrt(1 + gx ** 2 + gy ** 2)
    return np.stack([.5 - gx * s * .5, .5 - gy * s * .5, .5 + .5 * np.clip(ST, -1, 1)], -1)
