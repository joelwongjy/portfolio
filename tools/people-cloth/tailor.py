import bpy, sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, lib, mesh as M
from mathutils.bvhtree import BVHTree
from mathutils import Vector

SKIN, TOP, LOW, SHOE = 0, 1, 2, 3
Z = lambda p: np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1)
Y = lambda p: np.stack([p[:, 0], p[:, 2], -p[:, 1]], 1)
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
soft = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
J = dict(pelvis=1, chest=4, neck=5, head=6, armL=8, foreL=9, handL=10, armR=12, foreR=13, handR=14, thighL=15, calfL=16, footL=17, thighR=19, calfR=20, footR=21)

def halve(d):
    """split every body triangle in four without moving anything, so the garment edge follows the mask"""
    keep = d["tag"][d["f"][:, 0]] == 0; f = d["f"][keep]; u, inv, _, _ = M.edges(f); n = len(d["p"]); m = (n + inv).reshape(3, -1).T; out = dict(d)
    for k in ("p", "w", "x", "n", "uv"): out[k] = np.concatenate([d[k], (d[k][u[:, 0]] + d[k][u[:, 1]]) / 2])
    out["tag"] = np.concatenate([d["tag"], np.zeros(len(u), d["tag"].dtype)])
    q = np.concatenate([np.stack(t, 1) for t in ((f[:, 0], m[:, 0], m[:, 2]), (m[:, 0], f[:, 1], m[:, 1]), (m[:, 2], m[:, 1], f[:, 2]), (m[:, 0], m[:, 1], m[:, 2]))]); out["f"] = np.concatenate([d["f"][~keep], q]); return out

def source(name, split=False):
    d = halve(lib.load(name)) if split else lib.load(name); im = lib.image(f"{lib.PUB}/{name}.m.webp"); body = d["f"][d["tag"][d["f"][:, 0]] == 0]; c = d["uv"][body]
    m = np.mean([lib.sample(im, p) for p in [c.mean(1)] + [(c.mean(1) + c[:, k]) / 2 for k in range(3)]], 0)[:, :3]
    lab = np.where(m.max(1) < .4, 0, m.argmax(1) + 1)
    first, inv = M.weld(d["p"], d["tag"], None); f = inv[body]; n = len(first)
    good = (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 2] != f[:, 0]); f, c, lab = f[good], c[good], lab[good]
    for _ in range(4):
        for l in range(4):
            sel = np.where(lab == l)[0]
            if not len(sel): continue
            pc = M.pieces(f[sel], n)[f[sel][:, 0]]
            for i, k in zip(*np.unique(pc, return_counts=True)):
                if k > (6 if l == SKIN and lib.META[name]["sleeve"] < .1 else 36) * (4 if split else 1): continue
                isle = sel[pc == i]; ring = np.isin(f, f[isle]).any(1); ring[isle] = False; others = lab[ring]; others = others[others != l]
                if len(others): lab[isle] = np.bincount(others).argmax()
    s = dict(p=d["p"][first], w=M.mean(d["w"], inv, n), x=d["x"][first], f=f, uv=c, face=dict(lab=lab))
    s["x"] = np.stack([M.mean(d["x"], inv, n)[:, 0], *[np.maximum.reduceat(d["x"][np.argsort(inv, kind="stable")][:, k], np.r_[0, np.cumsum(np.bincount(inv, minlength=n))[:-1]]) for k in (1, 2, 3)]], 1)
    return d, s

def tree(p, f): return BVHTree.FromPolygons([Vector(v) for v in p], [tuple(map(int, t)) for t in f])

def borrow(src, p, keys):
    t = tree(src["p"], src["f"]); out = {k: np.zeros((len(p),) + src[k].shape[1:]) for k in keys}; dist = np.zeros(len(p)); nor = np.zeros((len(p), 3)); at = np.zeros((len(p), 3))
    for i, v in enumerate(p):
        q, n, fi, d = t.find_nearest(Vector(v)); tri = src["f"][fi]; A, B, C = src["p"][tri]; q = np.array(q)
        e0, e1, e2 = B - A, C - A, q - A; d00, d01, d11 = e0 @ e0, e0 @ e1, e1 @ e1; den = max(d00 * d11 - d01 * d01, 1e-14); y = (d11 * (e2 @ e0) - d01 * (e2 @ e1)) / den; z = (d00 * (e2 @ e1) - d01 * (e2 @ e0)) / den
        b = np.clip([1 - y - z, y, z], 0, 1); b /= b.sum()
        for k in keys: out[k][i] = b @ src[k][tri]
        dist[i] = d; nor[i] = n; at[i] = q
    return out, dist, nor, at

def tuck(s, rings, deep, thin, src, up=None, snug=False):
    """extrude boundary loops into the neighbouring garment"""
    p, f = s["p"], s["f"]; parts = {k: [s[k]] for k in ("p", "w", "x")}; faces, uvs = [f], [s["uv"]]; base = len(p); lab = [s["face"]["lab"]]; u, inv, c, e = M.edges(f)
    N = M.normals(p, f)
    for r in rings:
        mid = p[r].mean(0); touch = np.isin(f, r).any(1); inner = p[f[touch]].mean((0, 1)); axis = up if up is not None else unit(mid - inner)
        loc = {int(v): i for i, v in enumerate(r)}; last = r; m = len(r); uvr = np.zeros((m, 2)); lab0 = s["face"]["lab"][touch][0]
        for fi in np.where(touch)[0]:
            for k in range(3):
                if int(f[fi, k]) in loc: uvr[loc[int(f[fi, k])]] = s["uv"][fi, k]
        # uv continues inwards a touch away from the rim
        if lab0 == SHOE and up is None:
            for h, inn, dy in ((0, .16, .004), (1, .3, -.004), (2, .34, -.03)):
                q = p[r] * (1 - inn) + mid * inn + np.array([0, dy, 0]); parts["p"].append(q); parts["w"].append(s["w"][r]); parts["x"].append(s["x"][r]); new = np.arange(base, base + m); base += m; a, b = np.arange(m), (np.arange(m) + 1) % m
                faces += [np.stack([last[b], last[a], new[a]], 1), np.stack([last[b], new[a], new[b]], 1)]; uvs += [np.stack([uvr[b], uvr[a], uvr[a]], 1), np.stack([uvr[b], uvr[a], uvr[b]], 1)]; lab += [np.full(2 * m, SHOE)]; last = new
            continue
        incn = unit(N[r] - (N[r] @ axis)[:, None] * axis)
        for h in (.35, .7, 1.):
            q = p[r] - incn * thin * min(1, h * 1.6) + axis * deep * h; got, _, nn, at = borrow(src, q, ("w", "x"))
            if snug: q = q * (1 - min(1, h * 1.4)) + (at - nn * thin) * min(1, h * 1.4)
            parts["p"].append(q); parts["w"].append(got["w"]); parts["x"].append(np.maximum(got["x"], 0))
            new = np.arange(base, base + m); base += m
            a, b = np.arange(m), (np.arange(m) + 1) % m
            faces += [np.stack([last[b], last[a], new[a]], 1), np.stack([last[b], new[a], new[b]], 1)]; uvs += [np.stack([uvr[b], uvr[a], uvr[a]], 1), np.stack([uvr[b], uvr[a], uvr[b]], 1)]; lab += [np.full(2 * m, lab0)]; last = new
    return dict(p=np.concatenate(parts["p"]), w=np.concatenate(parts["w"]), x=np.concatenate(parts["x"]), f=np.concatenate(faces), uv=np.concatenate(uvs), face=dict(lab=np.concatenate(lab)))

THIGH = [(0, .094), (.15, .09), (.4, .08), (.7, .067), (.9, .061), (1., .0605)]
CALF = [(0, .0605), (.1, .057), (.28, .0575), (.45, .053), (.65, .042), (.82, .0355), (.93, .036), (1.1, .04)]
UPPER = [(0, .054), (.3, .05), (.6, .0465), (.85, .043), (1, .042)]
FORE = [(0, .042), (.2, .0435), (.5, .038), (.8, .0305), (1.05, .029)]

def limb(s, joint, girth, ids, kind):
    """anatomical limb in place of the cloth tube"""
    p = s["p"]; out = p.copy(); lj = joint
    for a, b, c, flip in ids:
        A, B, C = lj[a], lj[b], lj[c]; side = np.sign(A[0]); m = np.sign(p[:, 0]) == side
        q = p[m]; ab, bc = B - A, C - B; la, lb = np.linalg.norm(ab), np.linalg.norm(bc); t1 = (q - A) @ ab / la / la; t2 = (q - B) @ bc / lb / lb
        k = soft(-.12, .12, np.where(t2 > -.3, t2, -.3)) * (t1 > .5); c1 = A + np.outer(np.clip(t1, -.2, 1.3), ab); c2 = B + np.outer(np.clip(t2, -.3, 1.4), bc); mid = c1 * (1 - k)[:, None] + c2 * k[:, None]
        t = t1 * (1 - k) + (1 + t2) * k; bins = np.linspace(-.1, 2.05, 15); off = np.zeros((len(bins), 3)); got = np.zeros(len(bins))
        for i, v in enumerate(bins):
            wt = np.exp(-((t - v) / .1) ** 2); lim = np.linalg.norm(q - mid, axis=1) < .16; wt = wt * lim; got[i] = wt.sum(); off[i] = (wt[:, None] * (q - mid)).sum(0) / max(got[i], 1e-6)
        ok = got > .5; off = np.stack([np.interp(t, bins[ok], off[ok, i]) for i in range(3)], 1); mid = mid + off * (1. if kind == "arm" else .6)
        tab = [THIGH, CALF] if kind == "leg" else [UPPER, FORE]
        r = np.interp(t1, *zip(*tab[0])) * (1 - k) + np.interp(t2, *zip(*tab[1])) * k
        ax = unit(unit(ab)[None] * (1 - k)[:, None] + unit(bc)[None] * k[:, None]); o = q - mid; o -= (o * ax).sum(1, keepdims=True) * ax; o = unit(o)
        if kind == "leg":
            back = np.clip(-o[:, 2], 0, 1); front = np.clip(o[:, 2], 0, 1); calf = np.exp(-((t2 - .27) / .2) ** 2) * k; r *= 1 + .2 * back * calf - .1 * front * calf + .06 * front * np.exp(-((t2 - .02) / .07) ** 2); mid = mid + np.outer(calf, [0, 0, -.008]); mid = mid + np.outer((1 - k) * soft(1, .3, t1), [0, 0, .004])
        else: r *= 1 + np.where(t2 > .5, .22, 0) * soft(.5, 1, t2) * (2 * np.abs(o[:, 2]) - 1)
        out[m] = mid + o * (r * girth)[:, None]
    return out

def trim(s, turns=2, lean=.45, top=9.):
    """drop the turned-in strip the source models at its openings"""
    for _ in range(turns):
        p, f = s["p"], s["f"]; n = unit(np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]])); drop = np.zeros(len(f), bool); c = p[f].mean(1)
        for r in M.rims(f):
            if len(r) < 6 or p[r][:, 1].mean() > top: continue
            mid = p[r].mean(0); touch = np.isin(f, r).any(1); far = np.isin(f, f[touch]).any(1) & ~touch; axis = unit(mid - c[far].mean(0)) if far.any() else unit(mid - c[touch].mean(0)); out = unit(p[r] - mid)
            side = c - mid; side -= (side @ axis)[:, None] * axis; bad = touch & (((n * unit(side)).sum(1) < lean))
            if bad.sum() > .5 * touch.sum(): drop |= touch
        if not drop.any(): break
        s = M.compact(s, ~drop)
    return s

def drape(p, f, wall, wallf, pin, *, firm=None, grow=.03, stiff=1.5, frames=70, gap=.003, mass=.25, grip=8, name="g", rough=None, own=True):
    sc = bpy.context.scene
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    def obj(n, v, t): me = bpy.data.meshes.new(n); me.from_pydata(Z(v).tolist(), [], t.tolist()); me.validate(); o = bpy.data.objects.new(n, me); sc.collection.objects.link(o); return o
    w = obj("wall", wall, wallf); c = w.modifiers.new("c", "COLLISION"); w.collision.thickness_outer = gap; w.collision.thickness_inner = .02; w.collision.cloth_friction = 6; w.collision.damping = .3
    g = obj(name, p, f); vg = g.vertex_groups.new(name="pin")
    for i in np.where(pin > .01)[0]: vg.add([int(i)], float(pin[i]), "REPLACE")
    fg = g.vertex_groups.new(name="firm"); firm = pin if firm is None else np.maximum(pin, firm)
    for i in range(len(p)): fg.add([i], float(firm[i]), "REPLACE")
    m = g.modifiers.new("cloth", "CLOTH"); s = m.settings; s.vertex_group_shrink = "firm"; s.vertex_group_bending = "firm"; s.bending_stiffness_max = stiff * 5; s.quality = 9; s.mass = mass; s.air_damping = 2.5; s.vertex_group_mass = "pin"; s.pin_stiffness = grip
    s.tension_stiffness = s.compression_stiffness = 18; s.shear_stiffness = 8; s.bending_stiffness = stiff; s.tension_damping = s.compression_damping = 12; s.bending_damping = 1.2; s.shrink_min = -grow; s.shrink_max = 0
    k = m.collision_settings; k.collision_quality = 4; k.distance_min = gap; k.use_self_collision = own
    if rough is not None:
        og = g.vertex_groups.new(name="own"); og.add([int(i) for i in np.where(rough > .2)[0]], 1., "REPLACE"); k.vertex_group_self_collisions = "own"; k.self_distance_min = .003; k.self_friction = 5
    m.point_cache.frame_start = 1; m.point_cache.frame_end = frames; sc.frame_start = 1; sc.frame_end = frames
    for i in range(1, frames + 1): sc.frame_set(i)
    e = g.evaluated_get(bpy.context.evaluated_depsgraph_get()); v = np.zeros(len(p) * 3); e.data.vertices.foreach_get("co", v); return Y(v.reshape(-1, 3))

def hang(p, f, wall, wallf, pin, **o):
    """drape, and again more carefully if the cloth got away"""
    for more in (dict(), dict(own=False), dict(own=False, grow=0., stiff=12.)):
        q = drape(p, f, wall, wallf, pin, **{**o, **more})
        if np.isfinite(q).all() and np.linalg.norm(q - p, axis=1).max() < .3: return q
        print("again")
    return p.copy()

def even(q, f, rings, turns=10, reach=6):
    """iron the edge of every opening without moving the cloth above it much"""
    move = np.zeros_like(q); pin = np.zeros(len(q), bool)
    for r in rings:
        a = q[r].copy()
        for _ in range(turns): a = a * .5 + .25 * (np.roll(a, 1, 0) + np.roll(a, -1, 0))
        move[r] = a - q[r]; pin[r] = True
    return q + M.calm(move, f, reach, 1., pin[:, None]) * .9

def sweep(p, n=16):
    """height of the lower edge, all the way round"""
    c = p.mean(0); k = ((np.arctan2(p[:, 0] - c[0], p[:, 2] - c[2]) / np.pi + 1) * n / 2).astype(int) % n; return np.mean([p[k == i, 1].min() for i in range(n) if (k == i).any()])

def settle(a, b, f, wall, wallf, hems, *, lift=False, gap=.004, keep=None, still=None, reach=None):
    """keep the big folds, iron out pinched cloth and frayed openings"""
    d = b - a; u, _, _, _ = M.edges(f); la = np.linalg.norm(a[u[:, 0]] - a[u[:, 1]], axis=1) + 1e-6
    for _ in range(6):
        q = a + d; r = np.linalg.norm(q[u[:, 0]] - q[u[:, 1]], axis=1) / la; bad = np.zeros(len(a)); odd = ((r < .6) | (r > 1.5)).astype(float); np.maximum.at(bad, u[:, 0], odd); np.maximum.at(bad, u[:, 1], odd)
        if bad.mean() < .002: break
        k = np.clip(M.calm(bad, f, 5) * 2.2, 0, 1)[:, None]; d = d * (1 - k) + M.calm(d, f, 10) * k
    if len(hems):
        D = M.near(a, f, np.concatenate(hems)); k = soft(.075, .025, D)[:, None]; slow = d.copy()
        for r in hems:
            m = slow[r]
            for _ in range(60): m = m * .5 + .25 * (np.roll(m, 1, 0) + np.roll(m, -1, 0))
            slow[r] = m
        pin = np.zeros(len(a), bool); pin[np.concatenate(hems)] = True
        slow = M.calm(slow, f, 30, 1., pin[:, None]); d = d * (1 - k) + slow * k
        if lift:
            for r in hems: up = max(0, np.median(d[r][:, 1]) - .004); e = M.near(a, f, r); d[:, 1] -= up * soft(.45, 0, e); d[:, 1] = np.where(e < .3, np.minimum(d[:, 1], .004 + .05 * soft(.02, .3, e)), d[:, 1])
    if still is not None: d = d * (1 - np.clip(M.calm(still, f, 4), 0, 1))[:, None]
    if reach is not None and len(hems):
        e = M.near(a, f, hems[0]); short = np.clip(sweep((a + d)[e < .08]) - reach, 0, .07) + .012; print("lengthen", round(float(short), 3)); d[:, 1] -= short * soft(.24, 0, e)
    q = a + d; t = tree(wall, wallf)
    for _ in range(3):
        move = np.zeros(len(q)); nn = np.zeros_like(q)
        for i, v in enumerate(q):
            h, n, _, dist = t.find_nearest(Vector(v), .04)
            if h is None: continue
            n = np.array(n); s = (v - np.array(h)) @ n
            if s < gap: move[i] = min(gap - s, .03); nn[i] = n
        if keep is not None: move *= keep
        if move.max() < 5e-4: break
        q = q + M.calm(move[:, None] * nn, f, 2) * .5 + move[:, None] * nn * .5
    return q

def layered(p, f, reach=.014):
    """where the source models overlapping strips: gathers, cuffs, plackets, collars"""
    t = tree(p, f); n = M.normals(p, f); fn = unit(np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]])); hit = np.zeros(len(p))
    for i in range(len(p)):
        for s in (1, -1):
            a = n[i] * s; h = t.ray_cast(Vector(p[i] + a * .0008), Vector(a), reach)
            if h[0] is not None: hit[i] = 1
    u, _, c, _ = M.edges(f)
    # sharp turns count too
    a = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); near = np.zeros((len(p), 3)); 
    for k in range(3): np.add.at(near, f[:, k], fn)
    cnt = np.bincount(f.ravel(), minlength=len(p)); hit = np.maximum(hit, (np.linalg.norm(near, axis=1) / np.maximum(cnt, 1) < .62) * 1.)
    for _ in range(2): hit[np.unique(f[(hit[f] > 0).sum(1) >= 2])] = 1
    return np.clip(M.calm(hit, f, 4) * 1.6 - .25, 0, 1)
