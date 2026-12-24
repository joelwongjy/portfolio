"""Small hard-surface kit: lofted and lathed solids with real bevels, welded normals split at creases, baked occlusion."""
import numpy as np
TAU = 2 * np.pi
def unit(a): return a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-12)
def sgp(t, e): return np.sign(t) * np.abs(t) ** (2 / e)
def oval(n, w, h, e, phase=0):
    """n points round a superellipse, spread evenly along its length."""
    a = np.linspace(0, TAU, 721); p = np.stack([sgp(np.cos(a), e) * w, sgp(np.sin(a), e) * h], 1)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; t = (np.arange(n) + phase) / n * s[-1]
    return np.stack([np.interp(t, s, p[:, 0]), np.interp(t, s, p[:, 1])], 1)


class Kit:
    def __init__(self, q=1.0): self.q = q; self.P = []; self.F = []; self.M = []; self.C = []; self.n = 0; self.grp = []; self.UV = []
    def seg(self, n, least=6): return max(least, int(round(n * self.q / 2)) * 2)
    def add(self, p, f, mat, crease=38, uv=None):
        p = np.asarray(p, float); f = np.asarray(f, int)
        a, b, c = p[f[:, 0]], p[f[:, 1]], p[f[:, 2]]; keep = np.linalg.norm(np.cross(b - a, c - a), axis=1) > 1e-11
        self.P.append(p); self.F.append(f[keep] + self.n); self.M.append(np.full(len(p), mat)); self.C.append(crease); self.n += len(p); self.grp.append(len(p)); self.UV.append(np.zeros((len(p), 2)) if uv is None else uv)
    def grid(self, G, mat, ring=False, flip=False, crease=38, uv=None):
        """G[v][u] points; ring closes u."""
        G = np.asarray(G, float); m, n = G.shape[:2]; f = []
        i, j = np.meshgrid(np.arange(m - 1), np.arange(n if ring else n - 1), indexing="ij"); i, j = i.ravel(), j.ravel(); k = (j + 1) % n
        a, b, c, d = i * n + j, i * n + k, (i + 1) * n + k, (i + 1) * n + j
        f = np.concatenate([np.stack([a, b, c], 1), np.stack([a, c, d], 1)]); f = f[:, ::-1] if flip else f
        self.add(G.reshape(-1, 3), f, mat, crease, None if uv is None else np.asarray(uv).reshape(-1, 2))
    def loft(self, rows, mat, caps=(True, True), flip=False, crease=38):
        """Closed sections in order; ends closed with a fan."""
        rows = [np.asarray(r, float) for r in rows]
        if caps[0]: rows = [np.repeat(rows[0].mean(0)[None], len(rows[0]), 0)] + rows
        if caps[1]: rows = rows + [np.repeat(rows[-1].mean(0)[None], len(rows[0]), 0)]
        self.grid(np.array(rows), mat, True, flip, crease)
    def lathe(self, prof, at, ax, mat, n=24, crease=38, start=0):
        """prof: (radius, along) from one end to the other, round an axis."""
        ax = unit(np.asarray(ax, float)); x = unit(np.cross(ax, [0, 0, 1] if abs(ax[2]) < .9 else [1, 0, 0])); y = np.cross(ax, x); n = self.seg(n, 8); a = np.arange(n) / n * TAU + start; ring = np.cos(a)[:, None] * x + np.sin(a)[:, None] * y
        self.grid(np.array([np.asarray(at) + ax * h + ring * r for r, h in prof]), mat, True, False, crease)
    def tube(self, path, r, mat, n=10, steps=None, caps=True, crease=60):
        p = np.asarray(path, float)
        if steps:
            steps = max(4, int(steps * (.5 + .5 * self.q))); t = np.linspace(0, len(p) - 1, steps + 1); q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); o = []
            for u in t:
                i = min(int(u), len(p) - 2); f = u - i; a, b, c, d = q[i:i + 4]; o.append(.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3))
            p = np.array(o)
        r = np.broadcast_to(r, len(p)) if np.ndim(r) == 0 or len(np.atleast_1d(r)) == len(p) else np.interp(np.linspace(0, 1, len(p)), np.linspace(0, 1, len(r)), r)
        n = self.seg(n, 5); d = unit(np.gradient(p, axis=0)); x = unit(np.cross(d[0], [0, 0, 1] if abs(d[0][2]) < .9 else [1, 0, 0])); rows = []
        for i in range(len(p)):
            x = unit(x - d[i] * (x @ d[i])); y = np.cross(d[i], x); a = np.arange(n) / n * TAU; ring = np.cos(a)[:, None] * x + np.sin(a)[:, None] * y
            if caps and i == 0: rows += [p[i] - d[i] * r[i] * .45 + ring * r[i] * .55]
            rows.append(p[i] + ring * r[i])
            if caps and i == len(p) - 1: rows += [p[i] + d[i] * r[i] * .45 + ring * r[i] * .55]
        self.loft(rows, mat, (caps, caps), crease=crease)
    def box(self, c, half, mat, bevel=.004, e=None, R=np.eye(3), n=None, steps=2):
        """Rounded box: superelliptic plan with a rolled top and bottom edge."""
        c = np.asarray(c, float); w, h, d = half; steps = steps if self.q > .7 else 1; n = self.seg(n or 24, 8); rows = []
        def plan(k):
            w_, d_ = w - k, d - k
            if e: return oval(n, w_, d_, e)
            m = max(1, (n // 4) - 1); o = []; b = max(bevel - k * .3, 1e-4)
            for q in range(4):
                sx, sz = [(1, 1), (-1, 1), (-1, -1), (1, -1)][q]
                for i in range(m + 1): a = (q + i / m) * np.pi / 2; o.append([sx * (w_ - b) + b * np.cos(a), sz * (d_ - b) + b * np.sin(a)])
            return np.array(o)
        prof = [(bevel * (1 - np.sin(a)), -h + bevel * (1 - np.cos(a))) for a in np.linspace(0, np.pi / 2, steps + 1)]; prof += [(k, -y) for k, y in prof[::-1]]
        for k, y in prof: q = plan(k); rows.append(np.stack([q[:, 0], np.full(len(q), y), q[:, 1]], 1) @ R.T + c)
        self.loft(rows, mat, flip=True)
    def relief(self, surf, c, half, rings, mats, e=4, n=40, crease=30):
        """Concentric superelliptic rings on a surface: rings = (scale or inset, height). surf(a, b) gives points, a and b in metres round c."""
        n = self.seg(n, 12); rows = []
        def place(a, b, h):
            p = surf(c[0] + a, c[1] + b); d = 1e-3; nx = surf(c[0] + a + d, c[1] + b) - surf(c[0] + a - d, c[1] + b); ny = surf(c[0] + a, c[1] + b + d) - surf(c[0] + a, c[1] + b - d); return p + unit(np.cross(nx, ny)) * np.reshape(h, (-1, 1))
        for inset, h in rings:
            q = oval(n, max(half[0] - inset, 1e-5), max(half[1] - inset, 1e-5), e if half[0] - inset > 1e-3 and half[1] - inset > 1e-3 else 2); rows.append(place(q[:, 0], q[:, 1], h))
        mats = mats if isinstance(mats, list) else [mats] * (len(rows) - 1)
        i = 0
        while i < len(rows) - 1:
            j = i
            while j < len(rows) - 1 and mats[j] == mats[i]: j += 1
            self.grid(np.array(rows[i:j + 1]), mats[i], True, False, crease); i = j
        inner = np.array(rows[-1]); inset = rings[-1][0]
        # fill the middle with shrinking rings so it follows the surface
        q0 = oval(n, half[0] - inset, half[1] - inset, e); fill = [inner] + [place(q0[:, 0] * k, q0[:, 1] * k, rings[-1][1]) for k in (.62, .25, 0)]; self.grid(np.array(fill), mats[-1], True, False, crease)
    def screw(self, at, ax, r=.0045, mat=1):
        self.lathe([(r * 1.35, 0), (r * 1.35, .0004), (r, .0008), (r * .96, .0022), (r * .62, .0030), (r * .56, .0012), (0, .0012)], at, ax, mat, 14)

    def orient(self, others=()):
        """Turn every piece so its drawn side is the one that sees more sky."""
        from mathutils.bvhtree import BVHTree
        from mathutils import Vector
        P = np.concatenate(self.P + [p for p, _ in others]); o = self.n; F = list(self.F)
        for p, f in others: F.append(np.asarray(f) + o); o += len(p)
        tree = BVHTree.FromPolygons(P.tolist(), np.concatenate(F).tolist()); g = np.random.default_rng(4); d = unit(g.normal(size=(26, 3))); turned = 0
        for k, f in enumerate(self.F):
            if not len(f): continue
            pick = f[g.choice(len(f), min(30, len(f)), replace=False)]; a, b, c = P[pick[:, 0]], P[pick[:, 1]], P[pick[:, 2]]; n = unit(np.cross(b - a, c - a)); m = (a + b + c) / 3; see = [0., 0.]
            for q, nn in zip(m, n):
                for j, sg in enumerate((1, -1)):
                    w = d * np.sign(d @ (nn * sg))[:, None]; at = Vector(q + nn * sg * 2e-4)
                    for r in w: h = tree.ray_cast(at, Vector(r), .5)[3]; see[j] += 1 if h is None else h
            if see[1] > see[0] * 1.08: self.F[k] = f[:, ::-1]; turned += 1
        print("turned", turned, "of", len(self.F)); return self
    def mesh(self):
        P, F, M, UV = np.concatenate(self.P), np.concatenate(self.F), np.concatenate(self.M), np.concatenate(self.UV)
        crease = np.concatenate([np.full(n, c) for n, c in zip(self.grp, self.C)]); part = np.repeat(np.arange(len(self.grp)), self.grp)
        key = np.round(P / 2e-6).astype(np.int64); _, w = np.unique(np.column_stack([key, part, M]), axis=0, return_inverse=True); w = w.ravel()
        fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); area = np.linalg.norm(fn, axis=1); fu = fn / area[:, None]
        corner = w[F].ravel(); face = np.repeat(np.arange(len(F)), 3); order = np.argsort(corner, kind="stable"); corner, face = corner[order], face[order]; ci = np.arange(len(F) * 3)[order]
        ang = np.zeros(len(F) * 3)
        for k in range(3): a, b, c = P[F[:, k]], P[F[:, (k + 1) % 3]], P[F[:, (k + 2) % 3]]; ang[np.arange(len(F)) * 3 + k] = np.arccos(np.clip((unit(b - a) * unit(c - a)).sum(1), -1, 1))
        N = np.zeros((len(F) * 3, 3)); cut = np.r_[0, np.nonzero(np.diff(corner))[0] + 1, len(corner)]; cc = np.cos(np.radians(crease))
        convex = np.zeros(len(F) * 3)
        for s, e in zip(cut[:-1], cut[1:]):
            f = face[s:e]; same = fu[f] @ fu[f].T; g = ang[ci[s:e]] * np.sqrt(area[f]); lim = cc[F[f[0], 0]]; N[ci[s:e]] = unit((same > lim) * g @ fu[f])
            cen = P[F[f]].mean(1); p0 = P[F.ravel()[ci[s]]]; m = unit((fu[f] * g[:, None]).sum(0)); convex[ci[s:e]] = -((unit(cen - p0) @ m).mean())
        flat = F.ravel(); q = np.column_stack([w[flat], np.round(N * 200).astype(int)]); _, first, inv = np.unique(q, axis=0, return_index=True, return_inverse=True); inv = inv.ravel()
        F2 = inv.reshape(-1, 3); F2 = F2[(F2[:, 0] != F2[:, 1]) & (F2[:, 1] != F2[:, 2]) & (F2[:, 0] != F2[:, 2])]
        return dict(p=P[flat[first]], n=N[first], m=M[flat[first]], uv=UV[flat[first]], edge=np.clip(convex[first], -1, 1), f=F2)


def occlusion(meshes, rays=48, reach=.35, floor=True, seed=1):
    """Ambient occlusion for every vertex against all of the meshes."""
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    P = np.concatenate([m["p"] for m in meshes]); o = np.cumsum([0] + [len(m["p"]) for m in meshes]); F = np.concatenate([m["f"] + k for m, k in zip(meshes, o)])
    if floor: k = len(P); P = np.vstack([P, [[-3, 0, -3], [-3, 0, 3], [3, 0, 3], [3, 0, -3]]]); F = np.vstack([F, [[k, k + 1, k + 2], [k, k + 2, k + 3]]])
    tree = BVHTree.FromPolygons(P.tolist(), F.tolist()); g = np.random.default_rng(seed); i = np.arange(rays) + .5; r = np.sqrt(i / rays); a = i * 2.399963; D = np.stack([r * np.cos(a), r * np.sin(a), np.sqrt(1 - r * r)], 1); out = []
    for m in meshes:
        n = m["n"]; t = unit(np.cross(n, np.where(np.abs(n[:, :1]) < .7, [[1, 0, 0]], [[0, 1, 0]]))); b = np.cross(n, t); ao = np.zeros(len(n)); spin = g.random(len(n)) * TAU
        for v in range(len(n)):
            c, s = np.cos(spin[v]), np.sin(spin[v]); w = (D[:, :1] * c - D[:, 1:2] * s) * t[v] + (D[:, :1] * s + D[:, 1:2] * c) * b[v] + D[:, 2:] * n[v]; base = Vector(m["p"][v] + n[v] * 8e-4); hit = 0
            for d in w:
                h = tree.ray_cast(base, Vector(d), reach)[3]
                if h is not None: hit += 1 - (h / reach) ** .5 * .9
            ao[v] = 1 - hit / rays
        out.append(ao)
    return out
