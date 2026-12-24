"""Sew and drape one garment on the posed rider: blender -b --python sim.py -- shirt sit [spacing]
The first pose, "rest", sews the flat pattern pieces together on the standing body; every other pose starts from it and follows the body as it sits down."""
import sys, os, time, ctypes, subprocess; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from poses import *
from patterns import GARMENT
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = OUT + "/drape.dylib"
if not os.path.exists(LIB) or os.path.getmtime(LIB) < os.path.getmtime(HERE + "/drape.c"): subprocess.run(["clang", "-O3", "-march=native", "-ffast-math", "-shared", "-o", LIB, HERE + "/drape.c"], check=True)


def start(b, c, what):
    """Wrap the flat pieces round the resting body, a little outside it."""
    P = np.zeros((len(c.uv), 3)); names = list(c.pieces)
    if what == "shirt":
        for k, n in enumerate(names):
            i = c.part == k; u, v = c.uv[i].T
            if n in ("back", "frontL", "frontR"):
                th = u / .334 * np.pi / 2; up = np.clip((v - .5) / .25, 0, 1); ax, az = .205, .172 - .055 * up
                y = v + .815
                z = az * np.cos(th) * (1 if n != "back" else -1) + .024 + (-.030 if n == "back" else .006) * up; x = ax * np.sin(th) * (1 + .0 * up)
                P[i] = np.stack([x, y, z], 1)
            else:
                o = 1 if n[-1] == "L" else -1; s = n[-1]; A, B = b.at("upperarm01." + s), b.at("lowerarm01." + s); d = norm(B - A); fr = np.array([0, 0, 1.]); fr = norm(fr - d * (fr @ d)); upn = np.cross(fr, d) * o
                w = .205; th = o * u / w * np.pi * .98; r = .072
                q = A + np.outer(.115 - v, d) + r * (np.outer(np.cos(th), upn if upn[1] > 0 else -upn) + np.outer(np.sin(th), fr)); P[i] = q
    else:
        for k, n in enumerate(names):
            i = c.part == k; u, v = c.uv[i].T; o = 1 if n[-1] == "L" else -1; s = n[-1]; front = n.startswith("front")
            y = v * 1.0 - .005 + .02; H, K, A = b.at("upperleg01." + s), b.at("lowerleg01." + s), b.at("foot." + s)
            cx = np.interp(y, [A[1], K[1], .82, .95], [A[0], K[0], o * .118, o * .105]); cz = np.interp(y, [A[1], .3, K[1], .8, 1], [A[2] - .01, -.012, .012, .03, .012])
            half = np.interp(v, [0, .43, .775, .87, 1.0], [.093, .112, .165, .135, .115]); r = np.interp(v, [0, .43, .775, 1.0], [.062, .075, .108, .125])
            side = u if front != (n in ("frontL", "backR")) else u
            inward = side * (1 if n in ("frontR", "backL") else -1)       # positive towards the inseam
            th = inward / half * np.pi / 2; x = cx - o * r * np.sin(th) * np.interp(v, [.8, .95], [1, 1.02]); z = cz + r * np.cos(th) * (1.12 if front else -1.12)
            P[i] = np.stack([x, y, z], 1)
    return P


def seat():
    """Simple stand-ins for the cushion and the low back rest."""
    def slab(c, half, e, up):
        v, f = [], []; n, m = 40, 12
        for j in range(m + 1):
            b = np.pi * (j / m - .5)
            for i in range(n):
                a = 2 * np.pi * i / n; r = abs(np.cos(b)) ** (2 / 5); g = lambda t: np.sign(t) * abs(t) ** (2 / e)
                p = np.array([g(np.cos(a)) * half[0] * r, np.sign(np.sin(b)) * abs(np.sin(b)) ** (2 / 5) * half[1], g(np.sin(a)) * half[2] * r]); v.append(up @ p + c)
                if j < m: k = j * n + i; l = j * n + (i + 1) % n; f.append([k, k + n, l + n, l])
        return np.array(v), f
    return [("seat", *slab(V([0, .520, -.028]), (.235, .044, .218), 3.2, np.eye(3))), ("rest", *slab(V([0, .745, .252]), (.196, .115, .024), 3.4, rx(.17)))]


def weld(pairs, n):
    r = np.arange(n)
    for _ in range(6):
        for a, b in pairs: r[a] = r[b] = min(r[a], r[b])
    return r


def tris(q): q = np.asarray(q); return np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]) if q.shape[1] == 4 else q
FABRIC = dict(shirt=dict(mass=.15, warp=420, shear=9, bend=3.5e-6, thick=.0040, friction=.24), shorts=dict(mass=.26, warp=800, shear=26, bend=2.2e-5, thick=.0050, friction=.55))
WIND = dict(sit=2.6, leanL=3.4, leanR=3.4, rush=1.8, brake=1.0, wave=2.6, stand=.35, reach=.5)


class Set(ctypes.Structure):
    _fields_ = [(n, ctypes.c_int) for n in "frames subs keys nv nt ne npair npin bv bt".split()] + [(n, ctypes.c_float) for n in "fps warp shear bend damp thick friction self mass sewfrom sewto".split()]


def run(x, tri, uv, pairs, pins, pinat, body, when, btri, fric, bthick, rest, fabric, frames, grav, wind, self_=0., sew=0, subs=30, every=0, damp=1.6):
    f32 = lambda a: np.ascontiguousarray(a, np.float32); i32 = lambda a: np.ascontiguousarray(a, np.int32); ptr = lambda a: a.ctypes.data_as(ctypes.c_void_p)
    e1, e2 = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]; det = e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]; area = np.abs(det) / 2; dm = np.stack([e2[:, 1], -e2[:, 0], -e1[:, 1], e1[:, 0]], 1) / det[:, None]
    mv = np.zeros(len(x)); [np.add.at(mv, tri[:, k], area * fabric["mass"] / 3) for k in range(3)]; im = 1 / np.maximum(mv, 1e-9); im[pins] = 0
    E = {}
    for t in tri.tolist():
        for k in range(3): a, b, c = t[k], t[(k + 1) % 3], t[(k + 2) % 3]; E.setdefault((min(a, b), max(a, b)), []).append(c)
    bend = np.array([(a, b, *c) for (a, b), c in E.items() if len(c) == 2 and c[0] != c[1]])
    S = Set(frames, subs, len(when), len(x), len(tri), len(bend), len(pairs), len(pins), body.shape[1], len(btri), 60, fabric["warp"], fabric["shear"], fabric["bend"], damp, fabric["thick"], fabric["friction"], self_, fabric["mass"], 0, sew)
    X = f32(x).copy(); keep = frames // every if every else 0; anim = np.zeros((max(keep, 1), len(x), 3), np.float32); arr = [i32(tri), f32(dm), f32(area), i32(bend), f32(rest), i32(pairs), i32(pins), f32(pinat), f32(body), f32(when), i32(btri), f32(fric), f32(grav), f32(wind), f32(im)]; th = f32(bthick)
    ctypes.CDLL(LIB).drape(ctypes.byref(S), ptr(X), *[ptr(a) for a in arr], every, ptr(anim), ptr(th)); return X, anim


def main():
    from mathutils.bvhtree import BVHTree
    from mathutils.kdtree import KDTree
    a = sys.argv[sys.argv.index("--") + 1:]; what, pose = a[0], a[1]; h = float(a[2]) if len(a) > 2 else .008; t0 = time.time(); F = FABRIC[what]
    b = Body(); used = np.unique(b.quads); mp = -np.ones(len(b.v), int); mp[used] = np.arange(len(used)); quads = mp[b.quads]; v0, w0 = b.v[used], b.w[used]; bt = tris(quads); sewing = pose == "rest"
    if sewing:
        c = GARMENT[what](h); P = start(b, c, what); body = np.stack([v0, v0]); when = [0, 60]; frames = 120
    else:
        z = np.load(f"{OUT}/{what}_rest.npz"); h = float(z["h"]); c = GARMENT[what](h); P = z["x"][-1].astype(float) @ facing(0).T; stand = P; loc0 = [facing(0) if i == 0 else np.eye(3) for i in range(len(BONES))]; root0 = facing(0) @ b.head[0]
        if pose == "rush": P = np.load(f"{OUT}/{what}_sit.npz")["x"][-1].astype(float); _, p0, loc0 = resolve(b, keys(b)["sit"]); root0 = p0[0]          # he is already sitting when he leans into it
        R, p, loc = resolve(b, keys(b)[pose]); steps = 24; down = 70; settle = 84; frames = down + settle; when = [down * s / steps for s in range(steps + 1)] + [frames]; fr = []; Ms = []
        for s in range(steps + 1): t = s / steps; t = t * t * (3 - 2 * t); L = np.array([loc0[i] @ part(loc0[i].T @ loc[i], t) for i in range(len(BONES))]); M = matrices(b, *fk(b, L, root0 * (1 - t) + p[0] * t)); Ms.append(M); fr.append(skin(v0, w0, M))
        body = np.array(fr + [fr[-1]]); Ms.append(Ms[-1])
    fric = [np.ones(len(bt))]; thick = [np.ones(len(bt))]; btri = [bt]; n0 = len(v0); K = [body]
    afoot = pose in ("stand", "reach")
    if not sewing and not afoot:       # the seat comes up to meet him
        for n, v, q in seat():
            q = tris(q); g = np.cross(v[q[:, 1]] - v[q[:, 0]], v[q[:, 2]] - v[q[:, 0]]); q = q if (g * (v[q[:, 0]] - v.mean(0))).sum() > 0 else q[:, ::-1]
            off = lambda t, n=n: 0 * V([0, 0, 0]) if pose == "rush" else V([0, -.45, 0] if n == "seat" else [0, .06, .42]) * max(0, 1 - t / .85) ** 1.2
            K.append(np.array([v + off(min(1, w / 70)) for w in when])); btri.append(q + n0); n0 += len(v); fric.append(np.full(len(q), 1.4 if what == "shorts" else .8)); thick.append(np.ones(len(q)))
    if what == "shirt":                # the shorts are already on
        z = np.load(f"{OUT}/shorts_{dict(wave='sit', reach='stand').get(pose, pose)}.npz"); w_ = weld(z["pairs"], z["x"].shape[1]); q = w_[z["tri"]]; q = q[(q[:, 0] != q[:, 1]) & (q[:, 1] != q[:, 2]) & (q[:, 0] != q[:, 2])]
        z_, tw = z["anim"], z["when"]; A = np.stack([z["x"][-1]] * 2) if sewing else np.stack([(lambda k: (lambda a: z_[k - 1] * (1 - a) + z_[k] * a)((w - tw[k - 1]) / (tw[k] - tw[k - 1])))(int(np.clip(np.searchsorted(tw, w), 1, len(tw) - 1))) for w in when])
        K.append(A); btri.append(q + n0); n0 += A.shape[1]; fric.append(np.full(len(q), .3)); thick.append(np.full(len(q), .55))
    body = np.concatenate(K, 1); btri = np.concatenate(btri); fric = np.concatenate(fric); thick = np.concatenate(thick)
    pins = np.zeros(0, int); pinat = np.zeros((len(when), 0, 3))
    if what == "shorts":               # the waistband is held on the hips by its button and belt loops
        top = np.unique(np.concatenate([c.marks[(n, "waist")] for n in c.pieces])); pins = np.nonzero(np.array([min(np.linalg.norm(c.uv[top[c.part[top] == c.part[i]]] - c.uv[i], axis=1)) < .026 for i in range(len(c.uv))]))[0]
        tree = BVHTree.FromPolygons(v0.tolist(), quads.tolist()); kd = KDTree(len(v0)); [kd.insert(q, i) for i, q in enumerate(v0)]; kd.balance()
        if sewing:
            goal = np.array([(lambda f_, n_: np.array(f_) + np.array(n_) * .007)(*tree.find_nearest(tuple(P[i]))[:2]) for i in pins]); goal[:, 1] = P[pins, 1]
            w_ = weld(c.pairs, len(P)); g = {}; [g.setdefault(w_[i], []).append(k) for k, i in enumerate(pins)]
            for L in g.values(): goal[L] = goal[L].mean(0)
            pinat = np.stack([goal, goal])
        else:
            goal = stand[pins] @ facing(0); ww = np.array([np.mean([w0[j] for _, j, _ in kd.find_n(q, 6)], 0) for q in goal]); pinat = np.array([skin(goal, ww, M) for M in Ms])
    if what == "shirt" and pose == "rush":   # he sits on the tail and it stays where it was: the back pulls straight between it and the shoulders
        M0 = Ms[0]; kd = KDTree(len(v0)); [kd.insert(q, i) for i, q in enumerate(skin(v0, w0, M0))]; kd.balance(); back = c.part == list(c.pieces).index("back"); low = c.uv[back][:, 1].min()
        pins = np.nonzero(back & (c.uv[:, 1] < low + .030))[0]; ww = np.array([np.mean([w0[j] for _, j, _ in kd.find_n(q, 8)], 0) for q in P[pins]]); B = np.einsum("vb,bij->vij", ww, M0[:, :3, :3]); o = np.einsum("vb,bi->vi", ww, M0[:, :3, 3]); rest_ = np.array([np.linalg.solve(m, q - t) for m, q, t in zip(B, P[pins], o)]); pinat = np.array([skin(rest_, ww, M) for M in Ms])
    if what == "shirt" and not sewing:     # the collar stand holds the neckline against the nape and the sides of the neck
        from mathutils import Vector
        tree = BVHTree.FromPolygons(v0.tolist(), quads.tolist()); ang = np.linspace(0, np.pi * .8, 161); ring = []
        for q in ang:
            y = 1.520 + .036 * np.sin(min(q, np.pi / 2)) ** 2 - .05 * max(0, q - np.pi / 2) ** 1.5; o = V([0, y, .012]); d = V([np.sin(q), 0, -np.cos(q)]); r = tree.ray_cast(Vector(o), Vector(d), .2)[3] or .07; ring.append((o, d, min(r, .076)))
        rad = np.array([r for *_, r in ring]); rad = np.convolve(np.pad(rad, 6, mode="edge"), np.ones(13) / 13, "valid") + .0065; ring = np.array([o + d * r for (o, d, _), r in zip(ring, rad)]); side_ = np.sin(np.minimum(ang, np.pi / 2)) ** 2
        for i, q in enumerate(ring):     # and lies on the slope of the shoulder there, not in the air above it
            hit = tree.ray_cast(Vector(V([q[0], 1.62, q[2]])), Vector((0, -1, 0)), .2)[0]
            if hit is not None and hit.y < 1.60: ring[i, 1] += side_[i] * (hit.y + .007 - q[1])
        ring[:, 1] = np.convolve(np.pad(ring[:, 1], 8, mode="edge"), np.ones(17) / 17, "valid"); print("ring y", ring[::20].round(3).tolist()); arc = np.r_[0, np.cumsum(np.linalg.norm(np.diff(ring, axis=0), axis=1))]
        ids, goal = [], []; back_len = 0
        for n, keep in (("back", 9.), ("frontL", .032), ("frontR", .032)):
            m = c.marks[(n, "neck")]; uv = c.uv[m]; s_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(uv, axis=0), axis=1))]
            if n == "back": back_len = s_[-1] / 2; at = np.abs(s_ - back_len)
            else: at = back_len + (s_ if uv[0][1] > uv[-1][1] else s_[-1] - s_)
            side = -np.sign(P[m, 0])     # the body at rest faces +z, the cloth already the other way
            for i, a_, g_ in zip(m, at, side):
                if n != "back" and a_ - back_len > keep: continue
                ids.append(i); goal.append([np.interp(a_, arc, ring[:, k]) * (g_ if k == 0 else 1) for k in range(3)])
        ids, goal = np.array(ids), np.array(goal); kd = KDTree(len(v0)); [kd.insert(q, i) for i, q in enumerate(v0)]; kd.balance(); ww = np.array([np.mean([w0[j] for _, j, _ in kd.find_n(q, 8)], 0) for q in goal]); at_ = np.array([skin(goal, ww, M) for M in Ms])
        print("neckline", len(ids), "arc", round(back_len, 3), "side point", goal[np.abs(goal[:, 0]).argmax()].round(3)); pins, pinat = (ids, at_) if not len(pins) else (np.r_[pins, ids], np.concatenate([pinat, at_], 1))
    if sewing:
        grav = np.r_[np.zeros(55), np.linspace(0, 1, 15), np.ones(frames)]; x, anim = run(P, c.tri, c.uv[c.tri], c.pairs, pins, pinat, body, when, btri, fric, thick, P, F, frames, grav, np.zeros((frames, 3)), sew=50, damp=5)
        gap = np.linalg.norm(x[c.pairs[:, 0]] - x[c.pairs[:, 1]], axis=1); w_ = weld(c.pairs, len(x)); g = np.unique(w_, return_inverse=True)[1]; x = (np.stack([np.bincount(g, x[:, j]) for j in range(3)], 1) / np.bincount(g)[:, None])[g]; X = x[None]; aw = [0]
        print("seam gap", gap.mean().round(4), gap.max().round(4))
    else:
        w_ = weld(c.pairs, len(P)); ids, g = np.unique(w_, return_inverse=True); x0 = np.stack([np.bincount(g, P[:, j]) for j in range(3)], 1) / np.bincount(g)[:, None]; t = g[c.tri]; pw, first = np.unique(g[pins], return_index=True) if len(pins) else (pins, pins)
        wind = np.zeros((frames, 3)); wind[:, 2] = WIND[pose] * np.clip((np.arange(frames) - 72) / 20, 0, 1) * (1 + .25 * np.sin(np.arange(frames) * .37)); wind[:, 1] = wind[:, 2] * .10
        long = V([1, 1.07 if what == "shirt" and pose == "rush" else 1])     # bent double, the shirt is let out a little so it still meets the seat
        x, anim = run(x0, t, c.uv[c.tri] * long, np.zeros((0, 2)), pw, pinat[:, first], body, when, btri, fric, thick, x0, F, frames, np.ones(frames) * 1, wind if what == "shirt" else wind * .5, self_=min(.0055, h * .8), every=2)
        X = np.concatenate([anim[-20:, g], x[None, g]]); anim = anim[:, g]; aw = np.arange(1, frames // 2 + 1) * 2.
    st = np.linalg.norm(X[-1][c.tri[:, 1]] - X[-1][c.tri[:, 0]], axis=1) / np.linalg.norm(c.uv[c.tri[:, 1]] - c.uv[c.tri[:, 0]], axis=1)
    print(what, pose, "verts", len(P), "secs", round(time.time() - t0, 1), "stretch p1/50/99", np.percentile(st, [1, 50, 99]).round(3), "nan", np.isnan(X).any())
    np.savez_compressed(f"{OUT}/{what}_{pose}.npz", x=X, uv=c.uv, tri=c.tri, part=c.part, pairs=c.pairs, h=h, body=body[-1][:len(v0)], quads=quads, when=np.r_[0, aw], anim=(np.concatenate([P[None], anim]) if what == "shorts" and not sewing else np.zeros((1, 1, 3))))


if __name__ == "__main__": main()
