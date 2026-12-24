import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tailor import *
from show import show

FIT = {"m001": dict(hem=.54, legs=True, levels=2, placket=1, hold=0), "f002": dict(gown=True), "f022": dict(gown=True), "m004": dict(still=.07), "f019": dict(legs=True), "f202": dict(split=True, levels=1)}
def join(*parts):
    parts = [p for p in parts if p is not None and len(p["f"])]; n = np.cumsum([0] + [len(p["p"]) for p in parts]); keys = [k for k in parts[0] if k not in ("f", "face")]
    out = {k: np.concatenate([p[k] for p in parts]) for k in keys}; out["f"] = np.concatenate([p["f"] + o for p, o in zip(parts, n)]); out["face"] = {k: np.concatenate([p["face"][k] for p in parts]) for k in parts[0]["face"]}; return out

def lining(g, rings, thick, deep):
    """fold every opening inwards: outer edge, turned edge, inner face"""
    p, f = g["p"], g["f"]; N = M.calm(M.normals(p, f), f, 2); N = unit(N); src = np.concatenate(rings); D = M.near(p, f, src); keep = (D[f] < deep).all(1); q = f[keep]; ids, inv = np.unique(q, return_inverse=True); inv = inv.reshape(-1, 3); base = len(p)
    into = thick * (1 + .6 * soft(0, deep, D[ids])); r = {int(v): i for i, v in enumerate(ids)}
    out = dict(g); np_ = p[ids] - N[ids] * into[:, None]; out["p"] = np.concatenate([p, np_]); out["w"] = np.concatenate([g["w"], g["w"][ids]]); out["x"] = np.concatenate([g["x"], g["x"][ids]])
    for k in ("loose", "ease"):
        if k in g: out[k] = np.concatenate([g[k], g[k][ids]])
    faces = [f, inv[:, ::-1] + base]; uv = [g["uv"], g["uv"][keep][:, ::-1]]; lab = [g["face"]["lab"], g["face"]["lab"][keep]]; at = {}
    for fi in range(len(f)):
        if not keep[fi]: continue
        for k in range(3): at[int(f[fi, k])] = g["uv"][fi, k]
    for l in rings:
        a, b = l, np.roll(l, -1); ok = np.array([int(i) in r and int(j) in r for i, j in zip(a, b)]); a, b = a[ok], b[ok]
        ia, ib = np.array([r[int(i)] for i in a]) + base, np.array([r[int(i)] for i in b]) + base; ua, ub = np.array([at[int(i)] for i in a]), np.array([at[int(i)] for i in b])
        faces += [np.stack([b, a, ia], 1), np.stack([b, ia, ib], 1)]; uv += [np.stack([ub, ua, ua], 1), np.stack([ub, ua, ub], 1)]; lab += [np.full(2 * len(a), g["face"]["lab"][0])]
    out["f"] = np.concatenate(faces); out["uv"] = np.concatenate(uv); out["face"] = dict(lab=np.concatenate(lab)); return out

def openings(g):
    rs = sorted((x for x in M.rims(g["f"]) if len(x) > 7), key=lambda x: g["p"][x][:, 1].mean()); return rs[:-1]

def make(name, frames=70, sim=True):
    old = np.load(f"{lib.D}/out/{name}.sim.npz") if os.environ.get("KEEP") else None; prior = lambda k: old[k + "_raw"] if k + "_raw" in old else old[k + "_posed"]
    c = lib.META[name]; fit = dict(hem=1., levels=2, stiff=4., grow=.02, skirt=False, flare=.009, hold=1., placket=0); jacket = name in ("m004", "m007", "f015", "m006", "m015"); fit["legs"] = c["hem"] >= 1 and not c["one"] and not c["old"] and name not in ("m015", "f019"); fit["arms"] = c["sleeve"] >= 1 and not c["one"] and not jacket; fit.update(FIT.get(name, {})); joint = np.array(c["joint"]).reshape(23, 3); idle = lib.pose(name, "idle"); size = c["rest"][1] / .92
    d, s = source(name, fit.get("split")); lab = s["face"]["lab"]; P = lambda g: lib.skin(g["p"], g["w"], idle)
    legs = [(15, 16, 17, 1), (19, 20, 21, 1)]; arms = [(8, 9, 10, 1), (12, 13, 14, 1)]; girth = size * (.93 if c["female"] else 1)
    # body under the clothes
    s["face"]["id"] = np.arange(len(lab)); tops = trim(M.compact(s, lab == TOP), top=joint[5, 1] - .06) if (lab == TOP).any() else None; lows = trim(M.compact(s, lab == LOW)) if (lab == LOW).any() else None
    kept = np.isin(lab, (SKIN, SHOE)); [kept.__setitem__(g["face"]["id"], True) for g in (tops, lows) if g]; body = M.finer(M.compact(s, kept), min(1, fit["levels"] - 1)); n = M.normals(body["p"], body["f"]); flat = M.calm(body["p"], body["f"], 12); lb = body["face"]["lab"]; dressed = np.zeros(len(body["p"])); dressed[np.unique(body["f"][(lb == TOP) | (lb == LOW)])] = 1
    for _ in range(3): dressed[np.unique(body["f"][(dressed[body["f"]] > 0).any(1)])] = 1
    dressed = M.calm(dressed, body["f"], 3); neck = soft(joint[5, 1] - .02, joint[5, 1] + .05, body["p"][:, 1]); inset = dressed * (1 - neck)
    q = flat * inset[:, None] + body["p"] * (1 - inset)[:, None] - n * (.010 * size * inset + .006 * dressed * neck)[:, None]
    if not fit["skirt"]:
        k = soft(.02, .2, body["x"][:, 1]) * dressed; q = q * (1 - k)[:, None] + limb(body, joint, girth, legs, "leg") * k[:, None]
    k = soft(.05, .25, body["x"][:, 2]) * dressed; q = q * (1 - k)[:, None] + limb(body, joint, girth, arms, "arm") * k[:, None]
    body["p"] = q
    out = []; T = L = None; tops_ = np.zeros(len(s["p"]), bool); tops_[np.unique(s["f"][lab == TOP])] = True
    skin = M.compact(s, (lab == SKIN) | (lab == SHOE))
    if (lab == LOW).any():
        L = M.finer(lows, fit["levels"]); rs = M.rims(L["f"]); high = max(rs, key=lambda r: L["p"][r][:, 1].mean()); topy = L["p"][high][:, 1].mean()
        L = tuck(L, [high], .075 * size, .008, body, up=np.array([0, 1., 0]))
        # keep the hidden waistband inside the shirt
        got, dist, nn, at = borrow(body, L["p"], ("w",)); up = L["p"][:, 1] > topy + .012; L["p"][up] = at[up] + nn[up] * .005
        if fit["hem"] < 1: L = M.cut(L, L["x"][:, 1], fit["hem"])
        pin = soft(topy - .05, topy - .005, L["p"][:, 1]); a = P(L)
        D = M.near(L["p"], L["f"], np.concatenate(M.rims(L["f"]))); L["stuck"] = layered(a, L["f"]); pin = np.maximum(pin, L["stuck"] * fit["hold"]); feet = ~((body["x"][body["f"]][:, :, 1] > .93).any(1) & (fit["hem"] >= 1)); b = prior("L") if old else hang(a, L["f"], P(body), body["f"][feet], pin, rough=L["stuck"] * fit["hold"], firm=.8 * soft(.035, .01, D), grow=fit["grow"] * .5, stiff=fit["stiff"] * 2, frames=frames, mass=.35) if sim else a; L["raw"] = b; b = settle(a, b, L["f"], P(body), body["f"], openings(L), lift=fit["hem"] >= 1, keep=1 - soft(.3, .9, L["stuck"]) * (L["x"][:, 1] < .8))
        L["start"], L["posed"] = a, b; print(name, "low moved", np.linalg.norm(b - a, axis=1).max().round(3), "stuck", (L["stuck"] > .5).mean().round(2))
    if (lab == TOP).any():
        T = M.finer(tops, fit["levels"]); rs = M.rims(T["f"]); neck = max(rs, key=lambda r: T["p"][r][:, 1].mean()); high_ = [x for x in rs if x is neck or (c["sleeve"] < .1 and len(x) > 7 and T["p"][x][:, 1].mean() > joint[4, 1] - .02)]; D = M.near(T["p"], T["f"], np.concatenate(high_)); pin = soft(.10, .045, D)
        low_ = min(rs, key=lambda r: T["p"][r][:, 1].mean()); H = M.near(T["p"], T["f"], low_); T["p"] = T["p"] + unit(M.calm(M.normals(T["p"], T["f"]), T["f"], 6)) * (fit["flare"] * size * soft(.3, .02, H))[:, None]; a = P(T)
        wall, wf = P(body), body["f"]; E = M.near(T["p"], T["f"], np.concatenate(M.rims(T["f"]))); high = T["p"][neck][:, 1].min(); pin = np.maximum(pin, soft(high - .05, high - .02, T["p"][:, 1]))
        if L is not None: wf = np.concatenate([wf, L["f"] + len(wall)]); wall = np.concatenate([wall, L["posed"]])
        T["stuck"] = layered(a, T["f"]); pin = np.maximum(pin, T["stuck"] * fit["hold"]); b = prior("T") if old else hang(a, T["f"], wall, wf, pin, rough=T["stuck"] * fit["hold"], firm=.8 * np.maximum(soft(.035, .01, E), soft(.035, .02, np.abs(T["p"][:, 0])) * (T["p"][:, 2] > .05) * fit["placket"]), grow=fit["grow"], stiff=fit["stiff"], frames=frames) if sim else a; T["raw"] = b; b = settle(a, b, T["f"], wall, wf, openings(T), still=soft(1, .6, np.abs(T["p"][:, 0]) / fit["still"]) * (T["p"][:, 2] > .02) if "still" in fit else None, reach=sweep(P(s)[(tops_[:len(s["p"])]) & (s["x"][:, 2] < .05)]) if name != "m001" else None, keep=1 - np.maximum(pin * (T["p"][:, 1] > joint[4, 1]), soft(.5, 1, T["stuck"]) * (H > .1)))
        T["start"], T["posed"] = a, b; print(name, "top moved", np.linalg.norm(b - a, axis=1).max().round(3), "stuck", (T["stuck"] > .5).mean().round(2))
    np.savez(f"{lib.D}/out/{name}.sim.npz", **{f"{t}_{k}": v for t, g in (("T", T), ("L", L), ("B", body)) if g is not None for k, v in g.items() if k != "face"})
    r = dict(T=T, L=L, body=body, skin=skin, s=s, d=d, fit=fit, joint=joint, idle=idle, girth=girth, legs=legs, arms=arms, size=size)
    r["layers"] = finish(r); return r

def occlude(p, f, solid, solidf, far=.05, rays=14):
    """how shut in a point is, against itself and what it covers"""
    t = tree(np.concatenate([p, solid]) if len(solid) else p, np.concatenate([f, solidf + len(p)]) if len(solid) else f); n = M.normals(p, f); rng = np.random.default_rng(4); d = unit(rng.normal(size=(rays, 3))); out = np.zeros(len(p))
    for i in range(len(p)):
        o = Vector(p[i] + n[i] * .0025); hit = 0; tot = 0
        for v in d:
            v = v if v @ n[i] > 0 else -v; w = v @ n[i]; tot += w; h = t.ray_cast(o, Vector(v), far)
            if h[0] is not None: hit += w * (1 - h[3] / far)
        out[i] = hit / max(tot, 1e-6)
    return M.calm(out, f, 2)

def finish(r):
    T, L, body, s, joint, idle, size, fit, girth = [r[k] for k in ("T", "L", "body", "s", "joint", "idle", "size", "fit", "girth")]; lab = s["face"]["lab"]; out = []
    bt = tree(lib.skin(body["p"], body["w"], idle), body["f"])
    for g, kind in ((T, 1), (L, 2)):
        if g is None: continue
        f = g["f"]; q = M.calm(g["posed"], f, 1, .35)
        if fit["placket"] and kind == 1: k = (soft(.045, .02, np.abs(g["p"][:, 0])) * (g["p"][:, 2] > .03) * soft(joint[5, 1] - .03, joint[5, 1] - .08, g["p"][:, 1]))[:, None]; q = M.calm(q, f, 10) * k + q * (1 - k)
        for _ in range(3): g["w"] = M.calm(g["w"], f, 1)
        q = even(q, f, sorted((x for x in M.rims(f) if len(x) > 7), key=lambda x: g['p'][x][:, 1].mean())[:-1])
        gap = np.array([bt.find_nearest(Vector(v))[3] for v in q]); rs = [x for x in M.rims(f) if len(x) > 7]; ys = [g["p"][x][:, 1].mean() for x in rs]; loose = np.zeros(len(q))
        top = int(np.argmax(ys)); open_ = [x for i, x in enumerate(rs) if i != top]
        for i, x in enumerate(rs):
            if i == top: continue
            D = M.near(q, f, x); arm = np.median(g["x"][x][:, 2]) > .02; loose = np.maximum(loose, soft(.14 if arm else .34 if kind == 1 else .3, 0, D) * (.75 if arm else 1))
        loose *= np.clip(gap / .016, .15, 1) * (1 - .7 * g["stuck"] * fit["hold"])
        smooth = M.finer(dict(p=g["p"], w=g["w"], x=g["x"], f=f, uv=g["uv"]), 0) if False else None
        g["ease"] = unit(M.calm(M.normals(M.calm(g["p"], f, 6), f), f, 4)); g["loose"] = -loose if fit.get("gown") and (kind == 2 or L is None) else loose; g["posed"] = q; g["p"] = lib.unskin(q, g["w"], idle)
        g["x"][:, 0] = M.calm(g["x"][:, 0], f, 30)
        if kind == 2 and T is not None: hang_ = min(T["posed"][x][:, 1].mean() for x in M.rims(T["f"]) if len(x) > 7); g["x"][:, 0] *= 1 - .45 * soft(hang_, hang_ + .035, q[:, 1])
        shade = occlude(q, f, np.zeros((0, 3)), np.zeros((0, 3), int)); g["x"][:, 3] = np.clip(shade * 1.5, 0, 1); n0 = len(g["p"])
        thin = lining(g, open_, .0028 * size, .045 * size); D = thin["x"]; D[n0:, 3] = .75; thin["face"] = dict(lay=np.full(len(thin["f"]), kind)); out.append({k: thin[k] for k in ("p", "w", "x", "f", "uv", "ease", "loose", "face")})
    # skin and shoes
    k = r["skin"]; near_ = np.zeros(len(s["p"])); near_[np.unique(s["f"][(lab == TOP) | (lab == LOW)])] = 1; g = M.finer(k, fit["levels"]); rs = [x for x in M.rims(g["f"]) if len(x) > 7]
    D = M.near(g["p"], g["f"], np.concatenate(rs)) if rs else np.full(len(g["p"]), 9.)
    a = (soft(.09, .0, D) * (g["x"][:, 2] > .05) * (g["x"][:, 2] < .8))[:, None]; near = np.where(a[:, 0] > .001)[0]; at = g["p"].copy(); got = borrow(body, g["p"][near], ()); at[near] = got[3] - got[2] * .002; g["p"] = g["p"] * (1 - a) + at * a
    if not fit["skirt"]: a = (soft(.09, .0, D) * (g["x"][:, 1] > .1) * (g["x"][:, 1] < .9))[:, None]; g["p"] = g["p"] * (1 - a) + limb(g, joint, girth, r["legs"], "leg") * a
    g = tuck(g, rs, .07 * size, .004, body, snug=True); n = len(g["p"]); g["ease"] = M.normals(g["p"], g["f"]); g["loose"] = np.zeros(n); g["w"] = M.calm(g["w"], g["f"], 1); g["x"] = g["x"].copy(); g["x"][:, 3] = 0; g["face"] = dict(lay=np.full(len(g["f"]), 3)); out.append({k: g[k] for k in ("p", "w", "x", "f", "uv", "ease", "loose", "face")})
    # legs and arms hidden by cloth, for hems that are cut in the shader
    def under(l, ax, joints, kind, lo, hi):
        g = M.compact(s, lab == l); g = M.finer(g, fit["levels"]); g["p"] = M.calm(limb(g, joint, girth, joints, kind), g["f"], 14); m = (g["x"][g["f"]][:, :, ax] > lo).all(1) & (g["x"][g["f"]][:, :, ax] < hi).all(1); g = M.compact(g, m); g["w"] = M.calm(g["w"], g["f"], 2)
        low_ = [x for x in M.rims(g["f"]) if len(x) > 7 and g["p"][x][:, 1].mean() < .2]
        if kind == "leg" and low_: g["face"]["lab"][:] = 4; g = tuck(g, low_, .06 * size, .0, g, up=np.array([0, -1., .12]))
        g["ease"] = M.normals(g["p"], g["f"]); g["loose"] = np.zeros(len(g["p"])); g["x"] = g["x"].copy(); g["x"][:, 3] = 0; g["face"] = dict(lay=np.full(len(g["f"]), 4)); out.append({k: g[k] for k in ("p", "w", "x", "f", "uv", "ease", "loose", "face")})
    if L is not None and fit.get("legs"): under(LOW, 1, r["legs"], "leg", min(.2, fit["hem"] - .2), .99)
    if T is not None and fit.get("arms"): under(TOP, 2, r["arms"], "arm", .15, .985)
    return out

def save(name, r):
    d = r["d"]; rows = []; idx = []; base = 0
    for g in r["layers"]:
        n = M.normals(g["p"], g["f"]); f = g["f"]; ids = f.ravel(); uv = g["uv"].reshape(-1, 2); key = np.column_stack([ids, np.round(uv * 65535).astype(int)]); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); v = ids[first]; tag = np.full(len(v), 4 + g["face"]["lay"][0])
        rows.append(np.column_stack([g["p"][v], n[v], uv[first], g["ease"][v], g["loose"][v], g["x"][v], tag, g["w"][v]])); idx.append((inv.reshape(-1, 3) + base, g["face"]["lay"])); base += len(v)
    # head, hair, lashes: smoothed, untouched otherwise
    for t in (1, 2, 3):
        o = d["tag"][d["f"][:, 0]] == t
        if not o.any(): continue
        f0 = d["f"][o]; first, inv = M.weld(d["p"], d["tag"], None); f = inv[f0]; ok = (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 2] != f[:, 0]); g = M.compact(dict(p=d["p"][first], w=M.mean(d["w"], inv, len(first)), x=d["x"][first], n=M.mean(d["n"], inv, len(first)), f=f[ok], uv=d["uv"][f0][ok]), np.ones(ok.sum(), bool))
        if t == 1: g = M.finer({k: g[k] for k in ("p", "w", "x", "f", "uv")}, 1, fix=4)
        if t == 1: n = M.normals(g["p"], g["f"])
        else: n = unit(g["n"])
        f = g["f"]; ids = f.ravel(); uv = g["uv"].reshape(-1, 2); key = np.column_stack([ids, np.round(uv * 65535).astype(int)]); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); v = ids[first]
        rows.append(np.column_stack([g["p"][v], n[v], uv[first], n[v], np.zeros(len(v)), g["x"][v], np.full(len(v), t), g["w"][v]])); idx.append((inv.reshape(-1, 3) + base, np.full(len(f), 0))); base += len(v)
    a = np.concatenate(rows).astype(np.float32); print("cols", a.shape); a.tofile(f"{lib.D}/out/{name}.rows"); np.concatenate([np.column_stack([f, l]) for f, l in idx]).astype(np.uint32).tofile(f"{lib.D}/out/{name}.tris")

def looks(r, key):
    m = lib.pose(r["name"], key); col = {1: (.25, .45, .6), 2: (.6, .5, .35), 3: (.8, .55, .4), 4: (.75, .5, .38)}; return [(lib.skin(g["p"], g["w"], m), g["f"], col[g["face"]["lay"][0]]) for g in r["layers"]]

if __name__ == "__main__":
    a = sys.argv[sys.argv.index("--") + 1:]; bpy.ops.wm.read_factory_settings(use_empty=True)
    for name in a[0].split(","):
        t = time.time(); r = make(name); r["name"] = name; print(name, "made", round(time.time() - t, 1), {("top", "low", "skin", "under")[g["face"]["lay"][0] - 1]: len(g["f"]) for g in r["layers"]}); save(name, r)
        for k in (a[1].split(",") if len(a) > 1 else ["idle"]): show(looks(r, k), f"{lib.D}/out/{name}-{k}.png")
