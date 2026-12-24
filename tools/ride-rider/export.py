"""Gather every mesh of the rider and the scooter with bones, occlusion and material ids, for pack.mjs. blender -b --python export.py -- hi|lo [relief]"""
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cloth import *
import person, scooter, skintex
from person import bones as bone_ids, smooth
from kit import Kit
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
from mathutils import Vector
A = sys.argv[sys.argv.index("--") + 1:]; LOD = A[0]; HI = LOD == "hi"; Q = 1. if HI else .55; DIR = f"{OUT}/raw_{LOD}"; os.makedirs(DIR, exist_ok=True); META = {"meshes": {}}
RIG = dict(BODY=64, SEAT=65, FL=66, FR=67, RL=68, RR=69, TILLER=70, LEVL=71, LEVR=72, NEEDLE=73, HORNL=74, HORNR=75, LOAD=76, KEY=77)


def write(name, target, **a):
    META["meshes"][name] = {"count": len(a["p"]), "tris": len(a["f"]), "target": target, "streams": {}}
    for k, v in a.items(): v = np.ascontiguousarray(v, np.uint32 if k == "f" else np.float32); v.tofile(f"{DIR}/{name}.{k}"); META["meshes"][name]["streams"][k] = 1 if v.ndim == 1 else v.shape[1]
    print(name, len(a["p"]), "verts", len(a["f"]), "tris")


def four(w):
    """The four strongest bones of each vertex."""
    i = np.argsort(-w, 1)[:, :4]; k = np.take_along_axis(w, i, 1); k[k < .004] = 0; return i.astype(float), k / k.sum(1, keepdims=True)


RAYS = 40 if HI else 32; _i = np.arange(RAYS) + .5; _r = np.sqrt(_i / RAYS); _a = _i * 2.399963; DIRS = np.stack([_r * np.cos(_a), _r * np.sin(_a), np.sqrt(1 - _r * _r)], 1)
def shade(P, N, tree, reach=.32, lift=.0012, seed=1):
    """Share of the sky each point sees, with near blockers counting most."""
    g = np.random.default_rng(seed); t = unit(np.cross(N, np.where(np.abs(N[:, :1]) < .7, [[1., 0, 0]], [[0, 1., 0]]))); b = np.cross(N, t); out = np.ones(len(P)); s = g.random(len(P)) * 6.283; cs, sn = np.cos(s), np.sin(s)
    for v in range(len(P)):
        W = (DIRS[:, :1] * cs[v] - DIRS[:, 1:2] * sn[v]) * t[v] + (DIRS[:, :1] * sn[v] + DIRS[:, 1:2] * cs[v]) * b[v] + DIRS[:, 2:] * N[v]; o = Vector(P[v] + N[v] * lift); h = 0.
        for d in W:
            q = tree.ray_cast(o, Vector(d), reach)[3]
            if q is not None: h += 1 - .85 * (q / reach) ** .5
        out[v] = 1 - h / RAYS
    return out


def soup(*parts):
    P, F, o = [], [], 0
    for p, f in parts: P.append(p); F.append(np.asarray(f) + o); o += len(p)
    return BVHTree.FromPolygons(np.concatenate(P).tolist(), np.concatenate(F).tolist())
def ground(): return np.array([[-3., 0, -3], [-3, 0, 3], [3, 0, 3], [3, 0, -3]]), np.array([[0, 1, 2], [0, 2, 3]])
def frames(p, f): n = np.zeros_like(p); c = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]); [np.add.at(n, f[:, k], c) for k in range(3)]; return unit(n)


b = Body(); K = keys(b); POSE = {k: resolve(b, K[k]) for k in POSES}; MAT = {k: matrices(b, R, p) for k, (R, p, _) in POSE.items()}
used = np.unique(b.quads); mp = -np.ones(len(b.v), int); mp[used] = np.arange(len(used)); btri = mp[np.concatenate([b.quads[:, [0, 1, 2]], b.quads[:, [0, 2, 3]]])]; BV, BW = b.v[used], b.w[used]
# ------------------------------------------------------------------ the scooter
sc = scooter.build(1. if HI else .72, .74 if HI else .5); O = OUT + "/old/"; old = lambda n: (np.fromfile(O + n + ".v", np.float32).reshape(-1, 8).astype(float), np.fromfile(O + n + ".i", np.uint32).reshape(-1, 3)); R0, t0 = bars(0.)
AX = [(-.2475, -.8), (.2475, -.8), (-.2475, .06), (.2475, .06)]
def wheel_at(p, i): x, z = AX[i]; s = -1 if x < 0 else 1; return p * [s, 1, s] + [x, .127, z]
sc_parts = [(sc["body"]["p"], sc["body"]["f"]), (sc["seat"]["p"], sc["seat"]["f"])] + [(wheel_at(sc["wheel"]["p"], i), sc["wheel"]["f"]) for i in range(4)] + [(old("tiller")[0][:, :3] @ R0.T + t0, old("tiller")[1])]
# ------------------------------------------------------------------ clothes
D = [Drape("shirt"), Drape("shorts")]; [fix_normals(d) for d in D]; H = (.0134, .0150) if HI else (.0225, .028)
SH = [dress(d, h, 1. if HI else .5) for d, h in zip(D, H)]
cloth_tris = np.concatenate([D[0].tri, D[1].tri + len(D[0].c.uv)]); coarse = {k: np.concatenate([d.pos[k] for d in D]) for k in POSES}
kd = KDTree(len(BV)); [kd.insert(q, i) for i, q in enumerate(BV)]; kd.balance()
def weigh(P, n=14):
    out = np.zeros((len(P), 64))
    for i, p in enumerate(P): r = kd.find_n(p, n); d = np.array([x[2] for x in r]); k = 1 / (d + .012) ** 2; out[i] = (BW[[x[1] for x in r]] * k[:, None]).sum(0) / k.sum()
    return out
AFOOT = ("stand", "reach")
TREES = {k: soup((coarse[k], cloth_tris), (skin(BV, BW, MAT[k]), btri), *([] if k in AFOOT else [(sc["seat"]["p"], sc["seat"]["f"]), (sc["body"]["p"], sc["body"]["f"])]), ground()) for k in POSES}
P0 = np.concatenate([s.pose("rest") for s in SH]); cut = [0, SH[0].n, SH[0].n + SH[1].n]; F = np.concatenate([np.concatenate(SH[0].F), np.concatenate(SH[1].F) + cut[1]]); UV = np.concatenate([np.concatenate(s.UV) for s in SH]); M = np.concatenate([np.concatenate(s.M) for s in SH])
i4, w4 = four(weigh(P0)); w_full = np.zeros((len(P0), 64)); np.put_along_axis(w_full, i4.astype(int), w4, 1)
raw = np.concatenate([np.concatenate([np.einsum("ij,ijk->ik", w[1], s.d.c.uv[w[0]]) for w in s.W]) for s in SH]); under = np.where(np.arange(len(P0)) < cut[1], 0, .0060 * smooth(.76, .86, raw[:, 1]))     # the waistband draws in a little where the shirt always covers it
welds = np.unique(np.round(P0 / 3e-5).astype(np.int64), axis=0, return_inverse=True)[1].ravel()
streams = {}
for k in POSES:
    P = np.concatenate([s.pose(k) for s in SH]); N = np.zeros_like(P); c = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    [np.add.at(N, F[:, j], c) for j in range(3)]; Ns = np.zeros((welds.max() + 1, 3)); np.add.at(Ns, welds, N); N = unit(Ns[welds])
    # the panels take the smooth normal of the finely simulated cloth
    o = 0
    for s in SH: n = s.d.sheet[0]; _, nn = s.d.eval(s.W[0], k); N[o:o + n] = nn; o += s.n
    P = P - N * under[:, None]
    lim = .172 + .22 * (P[:, 1] - .75) - .022 * smooth(.12, .20, np.abs(P[:, 0])) + .2 * smooth(.850, .915, P[:, 1]) + .2 * smooth(.27, .33, np.abs(P[:, 0])); tail = np.arange(len(P)) < cut[1]; P[:, 2] = np.where(tail & (P[:, 2] > lim) & (k not in AFOOT), lim, P[:, 2])     # the tail stays on his side of the back rest
    B = blend(w_full, MAT[k]); inv = np.linalg.inv(B[:, :, :3]); streams["p_" + k] = np.einsum("ijk,ik->ij", inv, P - B[:, :, 3]); streams["n_" + k] = unit(np.einsum("ijk,ik->ij", inv, N))
    ao = shade(P, N, TREES[k]); Ao = np.zeros(welds.max() + 1); np.add.at(Ao, welds, ao); streams["o_" + k] = (Ao / np.bincount(welds))[welds]; print("cloth", k, ao.mean().round(3), flush=True)
# how freely each point can flutter: the hem at the back and sides, the sleeve openings, a little everywhere else
loose = np.zeros(len(P0)); d = D[0]; names = d.names; part = np.concatenate([np.concatenate(s.S) for s in SH]); loc = np.concatenate([np.concatenate([w[0][:, 0] * 0 for w in s.W]) for s in SH]); of = spots("shirt", d.c); of2 = spots("shorts", D[1].c); isshirt = np.arange(len(P0)) < cut[1]
y = raw[:, 1]; isarm = isshirt & (part >= 3)
loose = np.where(isarm, smooth(.06, -.13, y), np.where(isshirt, .22 + .78 * smooth(.42, .02, y), .5 * smooth(.66, .54, y)))
write("cloth", 0, p=streams["p_sit"], f=F, uv=UV, m=M, x=np.stack([loose, isarm.astype(float)], 1), i=i4, w=w4, **streams)
# ------------------------------------------------------------------ skin
sp, sw, tri, tuv, tag = person.skin_parts(b); g = tag[tri].mean(1); c = sp[tri].mean(1); u = tuv.mean(1)
part = skintex.parts(g, c, u)
for s in (".L", ".R"):       # skin that sleeve and sock always hide gives way, so nothing pokes through when cloth and arm swing apart
    A, Z, K_, F_ = (b.at(x + s) for x in ("upperarm01", "lowerarm01", "lowerleg01", "foot")); near = np.sign(sp[:, 0]) == np.sign(A[0])
    def tuck(mask, a, z, amount): d = unit(z - a); r = (sp - a) - ((sp - a) @ d)[:, None] * d; sp[:] = sp - unit(r) * (mask * amount)[:, None]
    t_ = (sp - A) @ (Z - A) / ((Z - A) @ (Z - A)); arm_ = near & (tag[:, 1] > .35) & (tag[:, 0] < .4); tuck(arm_, A, Z, .021 * smooth(.70, .42, t_) + .006 * smooth(.90, .72, t_)); tuck(near & (sp[:, 1] < .2), F_, K_, .0055 * smooth(.163, .150, sp[:, 1]))
sleeve = (tag[:, 1] > .35) & (tag[:, 0] < .4) & (tag[:, 2] < .5)
junk = ((u[:, 1] > .54) & (u[:, 1] < .645) & (u[:, 0] < .165)) | ((u[:, 0] > .75) & (u[:, 1] < .145)) | ((part == 1) & ((np.hypot(c[:, 0], c[:, 2] - .015) > .094) | (c[:, 1] < 1.462)))
tri, tuv, part = tri[~junk], tuv[~junk], part[~junk]; auv = skintex.place(tuv, part)
NR = frames(sp, tri); posed = skin(sp, sw, MAT["sit"]); pn = frames(posed, tri); gone = np.zeros(len(sp), bool)
key = np.column_stack([tri.ravel(), np.round(auv.reshape(-1, 2) * 16384).astype(int)]); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); vi = tri.ravel()[first]
ao = shade(posed[vi], pn[vi], TREES["sit"], lift=.002); ao = np.where(sleeve[vi], .42 + .58 * ao, ao)
hp, hf, huv, hw, hn, (line, el, aa) = person.hair(b, person.Crown(b), 1100 if HI else 480, Q); C = person.Crown(b); dd = sp - C.c; el = np.arctan2(dd[:, 1], np.hypot(dd[:, 0], dd[:, 2])); aa = np.abs(np.arctan2(dd[:, 0], dd[:, 2]))
ln = np.where(aa > 2.25, -.47 - .025 * np.cos((aa - np.pi) * 3), np.where(aa > 1.78, -.485 + (2.25 - aa) * 1.12, np.where(aa > 1.52, .10, np.where(aa > 1.30, -.06, .30)))); ear = (np.abs(sp[:, 0]) > .0765) & (sp[:, 1] < 1.70) & (sp[:, 1] > 1.625) & (aa > 1.2) & (aa < 2.2); scalp = smooth(ln - .085, ln + .15, el) * (tag[:, 0] > .5) * ~ear * smooth(1.25, 1.36, aa)
i4, w4 = four(sw); beard = np.exp(-((sp[:, 1] - 1.585) / .045) ** 2) * smooth(.02, .09, sp[:, 2]) * (tag[:, 0] > .5)
write("skin", 8600 if HI else 3700, p=sp[vi], n=NR[vi], f=inv.reshape(-1, 3), uv=auv.reshape(-1, 2)[first], m=part[0] * 0 + np.zeros(len(vi)), x=np.stack([scalp[vi], beard[vi]], 1), i=i4[vi], w=w4[vi], o=ao)
# ------------------------------------------------------------------ hair
hw = hw / hw.sum(1, keepdims=True); i4, w4 = four(hw); depth = shade(skin(hp, hw, MAT["sit"]), unit(np.einsum("ijk,ik->ij", blend(hw, MAT["sit"])[:, :, :3], hn)), TREES["sit"], .12, .004); write("hair", 0, p=hp, n=hn, f=hf, uv=huv, m=np.zeros(len(hp)), x=np.zeros((len(hp), 2)), i=i4, w=w4, o=depth)


# ------------------------------------------------------------------ the t-shirt's collar and chest, seen inside the shirt
def tee():
    k = Kit(Q); t = BVHTree.FromPolygons(BV.tolist(), btri.tolist()); n = 56 if HI else 32; a = np.arange(n) / n * 2 * np.pi
    def ring(back, front, out, deep=0):
        r = []
        for q in a: y = (back + front) / 2 + (back - front) / 2 * -np.cos(q) + (.046 if deep == 0 else .02) * np.sin(q) ** 2; o = Vector((0, y, .012)); d = Vector((np.sin(q), 0, np.cos(q))); h = t.ray_cast(o, d, .3)[0]; h = np.array(h) if h is not None else np.array(o) + np.array(d) * .06; r.append(h + np.array(d) * (out - deep * smooth(.35, .75, abs(np.sin(q)))))
        r = np.array(r); r[:, 1] -= .070 * smooth(.05, .09, np.abs(r[:, 0])) * (deep > 0); r[:, 0] = np.clip(r[:, 0], -.115, .115) if deep > 0 else r[:, 0]     # over the shoulders only the shirt is ever seen
        for _ in range(3): r = (r * 2 + np.roll(r, 1, 0) + np.roll(r, -1, 0)) / 4
        return r
    k.grid([ring(1.540, 1.476, -.001), ring(1.5415, 1.4775, .0022), ring(1.5405, 1.4765, .0040), ring(1.531, 1.466, .0042), ring(1.5225, 1.4565, .0040), ring(1.5215, 1.4555, .0026)], person.TEE, True, True, uv=[np.stack([a * .07, np.full(n, y)], 1) for y in np.linspace(0, .02, 6)])
    k.grid([ring(1.523, 1.457, .0026), ring(1.51, 1.44, .0030, .022), ring(1.49, 1.41, .0034, .024), ring(1.47, 1.37, .0036, .032), ring(1.45, 1.33, .0036, .036)], person.TEE, True, True, uv=[np.stack([a * .07, np.full(n, y)], 1) for y in np.linspace(.03, .15, 5)])
    # and its lower half, for when the shirt rides up over the waistband
    a2 = np.arange(n // 2) / (n // 2) * 2 * np.pi
    def low(y, out): r = np.array([(lambda h, d: (np.array(h) if h is not None else np.array([0, y, 0]) + np.array(d) * .14) + np.array(d) * out)(t.ray_cast(Vector((0, y, 0)), Vector((np.sin(q), 0, np.cos(q))), .22)[0], Vector((np.sin(q), 0, np.cos(q)))) for q in a2]); return (r * 2 + np.roll(r, 1, 0) + np.roll(r, -1, 0)) / 4
    Y = np.linspace(1.24, .985, 9 if HI else 6); k.grid([low(y, -.020) for y in Y], person.TEE, True, True, uv=[np.stack([a2 * .13, np.full(len(a2), y + 1)], 1) for y in Y], crease=80); m = k.orient([(BV, btri)]).mesh(); return m, weigh(m["p"])


# ------------------------------------------------------------------ worn things and the scooter share one material
hard = []
def solid(name, m, w, target, tree=None, posed=None, bone=None):
    if bone is not None: i4, w4 = np.tile([bone, 0, 0, 0], (len(m["p"]), 1)).astype(float), np.tile([1., 0, 0, 0], (len(m["p"]), 1))
    else: i4, w4 = four(w)
    P, N = posed if posed else (m["p"], m["n"]); ao = shade(P, N, tree) if tree is not None else np.ones(len(P)); ao = np.maximum(ao, .5 * (m["p"][:, 1] < 1.3)) if name == "tee" else ao;     # light finds its way in at the waist
    write(name, target, p=m["p"], n=m["n"], f=m["f"], uv=m["uv"], m=m["m"], x=np.stack([m["edge"] * .5 + .5, np.zeros(len(P))], 1), i=i4, w=w4, o=ao); hard.append(name); return ao
def worn(name, m, w, target): B = blend(w, MAT["sit"]); n = unit(np.einsum("ijk,ik->ij", B[:, :, :3], m["n"])); solid(name, m, w, target, soup((coarse["sit"], cloth_tris), (skin(BV, BW, MAT["sit"]), btri), (skin(m["p"], w, MAT["sit"]), m["f"]), ground()), (skin(m["p"], w, MAT["sit"]), n))
capk, _ = person.cap(b, Q); m = capk.orient().mesh(); worn("cap", m, person.gear_weights(b, m["p"], m["m"], "head"), 3700 if HI else 1400)
m = person.glasses(b, Q).orient().mesh(); worn("glasses", m, person.gear_weights(b, m["p"], m["m"], "head"), 900 if HI else 450)
for s in (".L", ".R"):
    for n, k, t in zip(("shoe", "sock"), person.shoe(b, s, Q), (2900 if HI else 950, 0)): m = k.orient().mesh() if n == "shoe" else k.mesh(); g_ = person.gear_weights(b, m["p"], m["m"], s); u_ = smooth(.085, .115, m["p"][:, 1])[:, None] * (n == "sock"); worn(n + s[1], m, g_ * (1 - u_) + (weigh(m["p"], 10) * u_ if n == "sock" else 0), t)
m, w = tee(); worn("tee", m, w, 0)
full = soup(*sc_parts, ground(), (coarse["sit"], cloth_tris), (skin(BV, BW, MAT["sit"]), btri)); alone = soup(*sc_parts, ground())

def only(m, keep): f = m["f"][keep[m["f"]].all(1)]; u, i = np.unique(f, return_inverse=True); return {**{k: m[k][u] for k in ("p", "n", "m", "uv", "edge")}, "f": i.reshape(-1, 3)}
plate = sc["frame"]["m"] == 13
solid("body", only(sc["frame"], ~plate), None, 5700 if HI else 2150, alone, bone=RIG["BODY"]); solid("plate", only(sc["frame"], plate), None, 0, alone, bone=RIG["BODY"]); solid("fenders", sc["fenders"], None, 4200 if HI else 1500, alone, bone=RIG["BODY"]); solid("seat", sc["seat"], None, 3000 if HI else 1700, full, bone=RIG["SEAT"])
m = sc["wheel"]; ws = soup((m["p"] - 0, m["f"])); ao = solid("wheel", m, None, 0, ws, bone=RIG["FL"])
# ------------------------------------------------------------------ the bars and what is in the basket keep their painted sheets
till = [("tiller", RIG["TILLER"]), ("leverL", RIG["LEVL"]), ("leverR", RIG["LEVR"]), ("dial", RIG["TILLER"]), ("needle", RIG["NEEDLE"]), ("hornL", RIG["HORNL"]), ("hornR", RIG["HORNR"]), ("key", RIG["KEY"]), ("fob", RIG["KEY"])]
load = [("map", RIG["TILLER"])] + [(n, RIG["LOAD"]) for n in ("shopee", "kisi", "propel", "tiktok", "projects")]
for group, lst in (("bars", till), ("load", load)):
    for n, bone in lst:
        v, f = old(n); t = {"tiller": 6400 if HI else 2700, "map": 1100 if HI else 420}.get(n, len(f) if HI and len(f) < 700 else int(len(f) * (.21 if HI else .065))); write(f"{group}_{n}", t, p=v[:, :3], n=v[:, 3:6], f=f, uv=v[:, 6:], m=np.zeros(len(v)), x=np.zeros((len(v), 2)), i=np.tile([bone, 0, 0, 0], (len(v), 1)), w=np.tile([1., 0, 0, 0], (len(v), 1)), o=np.ones(len(v)))
# ------------------------------------------------------------------ the skeleton
rig = json.load(open(os.path.dirname(os.path.abspath(__file__)) + "/../../src/parts/scooter/rig.json"))
hands = {}
for s in (".L", ".R"): Rb, tb = bars(0.); i = IDX["wrist" + s]; R, p, _ = POSE["sit"]; g = K["sit"]["hand" + s]; hands[s[1]] = dict(at=(Rb.T @ (g["at"] - tb)).tolist(), quat=quat(Rb.T @ R[i]).tolist())
feet = {s[1]: dict(at=POSE["sit"][1][IDX["foot" + s]].tolist(), quat=quat(POSE["sit"][0][IDX["foot" + s]]).tolist()) for s in (".L", ".R")}
META["rig"] = dict(names=BONES, up=UP.tolist(), head=b.head.round(6).tolist(), step=b.step.round(6).tolist(), poses={k: dict(root=p[0].round(6).tolist(), quats=np.array([quat(x) for x in L]).round(6).tolist()) for k, (R, p, L) in POSE.items()}, hands=hands, feet=feet, elbows={k: [norm(K[k]["hand.L"]["elbow"]).tolist(), norm(K[k]["hand.R"]["elbow"]).tolist()] for k in POSES}, stem=[STEM[0].tolist(), STEM[1].tolist()], rake=RAKE, steer=STEER, axles=[[x, .127, z] for x, z in AX], extra=RIG, tiller=rig["tiller"])
json.dump(META, open(DIR + "/meta.json", "w"))
if len(A) > 1:
    import bpy; a = relief(*D); im = bpy.data.images.new("o", a.shape[1], a.shape[0], alpha=False); im.colorspace_settings.name = "Non-Color"; im.pixels.foreach_set(np.concatenate([a[::-1], np.ones(a.shape[:2] + (1,))], 2).astype(np.float32).ravel()); im.filepath_raw = OUT + "/relief.png"; im.file_format = "PNG"; im.save(); print("relief done")
