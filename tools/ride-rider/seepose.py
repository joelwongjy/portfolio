import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy; from poses import *; import show
O = OUT + "/old/"
def old(n): return np.fromfile(O + n + ".v", np.float32).reshape(-1, 8), np.fromfile(O + n + ".i", np.uint32).reshape(-1, 3)
b = Body(); used = np.unique(b.quads); mp = -np.ones(len(b.v), int); mp[used] = np.arange(len(used)); q = mp[b.quads]
show.clear(); show.stage((560, 560), samples=8); only = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else list(keys(Body()))
for n in ("body", "tiller", "leverL", "leverR"):
    v, f = old(n); show.mesh("s_" + n, v[:, :3], f, (.25, .05, .05) if n == "body" else (.12, .12, .13))
for n in only:
    k = keys(b)[n]; R, p, _ = resolve(b, k)
    for o in list(bpy.data.objects):
        if o.name.startswith("rider"): bpy.data.objects.remove(o)
    show.mesh("rider", skin(b.v[used], b.w[used], matrices(b, R, p)), q, (.62, .5, .42))
    A, t = bars({"leanL": STEER, "leanR": -STEER}.get(n, 0)); M = np.eye(4); M[:3, :3] = A; M[:3, 3] = t; C = np.array([[1, 0, 0, 0], [0, 0, -1, 0], [0, 1, 0, 0], [0, 0, 0, 1.]])
    from mathutils import Matrix
    for m in ("tiller", "leverL", "leverR"): bpy.data.objects["s_" + m].matrix_world = Matrix((C @ M @ C.T).tolist())
    mid = V([0, .75, -.2])
    for w, e in (("behind", [0, .75, 3]), ("side", [2.6, .3, 0]), ("front", [-1.5, .6, -2.3])): show.shoot(f"{OUT}/p_{n}_{w}.png", mid + V(e), mid, 34)
    c = p[IDX["finger3-1.R"]]; show.shoot(f"{OUT}/p_{n}_hand.png", c + V([.28, .35, .3]), c, 30)
    print(n, [np.linalg.norm(p[IDX["wrist" + s]] - k["hand" + s]["at"]).round(3) for s in (".L", ".R")], "knee", p[IDX["lowerleg01.L"]].round(3), "shoulder", p[IDX["upperarm01.L"]].round(3))
