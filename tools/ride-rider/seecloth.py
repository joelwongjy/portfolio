import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy; from poses import *; import show
a = sys.argv[sys.argv.index("--") + 1:]; frame = int(a[1]) if len(a) > 1 else -1
def rm(p):
    for o in list(bpy.data.objects):
        if o.name.startswith(p): bpy.data.objects.remove(o)
show.clear(); show.stage((1000, 1000), samples=16)
for pose in a[0].split(","):
    rm("x_")
    for w, col in (("shirt", (.05, .30, .33)), ("shorts", (.46, .36, .24))):
        try: z = np.load(f"{OUT}/{w}_{'sit' if w == 'shorts' and pose == 'wave' else pose}.npz")
        except FileNotFoundError: continue
        x = z["x"][frame].copy(); r = z["pairs"]
        if frame != 0: m = (x[r[:, 0]] + x[r[:, 1]]) / 2; x[r[:, 0]] = m; x[r[:, 1]] = m
        show.mesh("x_" + w, x, z["tri"], col, .85)
    b = Body(); used = np.unique(b.quads); 
    show.mesh("x_body", z["body"] if frame != 0 else b.v[used], z["quads"], (.55, .38, .28), .55)
    if pose != "rest" and "x_seat" not in bpy.data.objects:
        O = OUT + "/old/"
        from sim import seat
        for n, v, q in seat(): show.mesh("s_" + n, v, q, (.03, .03, .03), .5)
        for n in ("tiller",): show.mesh("s_" + n, np.fromfile(O + n + ".v", np.float32).reshape(-1, 8)[:, :3], np.fromfile(O + n + ".i", np.uint32).reshape(-1, 3), (.05, .05, .05))
    mid = z["x"][frame].mean(0) * [1, 0, 1] + [0, .9, 0]
    for n, e in (("behind", [0, .45, 2.5]), ("side", [2.45, .4, .2]), ("three", [-1.5, .5, 1.6]), ("front", [.6, .3, -2.4])): show.shoot(f"{OUT}/c_{pose}_{n}.png", mid + np.array(e), mid, 36)
