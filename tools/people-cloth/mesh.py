import numpy as np

def weld(p, tag, f):
    key = np.column_stack([np.round(p * 1e5).astype(np.int64), tag])
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    return first, inv.ravel()

def mean(a, idx, n):
    out = np.zeros((n,) + a.shape[1:]); c = np.bincount(idx, minlength=n).astype(float); np.add.at(out, idx, a)
    return out / np.maximum(c, 1).reshape((-1,) + (1,) * (a.ndim - 1))

def edges(f):
    e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); s = np.sort(e, 1)
    u, inv, c = np.unique(s, axis=0, return_inverse=True, return_counts=True)
    return u, inv.ravel(), c, e

def normals(p, f):
    m = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]); n = np.zeros_like(p)
    for k in range(3): np.add.at(n, f[:, k], m)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)

def loop(f, n):
    """one step of Loop: returns new faces, stencil function and edge midpoint ids (3 per face)"""
    u, inv, c, _ = edges(f); m = len(u); mids = (n + inv).reshape(3, -1).T
    opp = np.zeros((m, 2), int); seen = np.zeros(m, int); o = np.concatenate([f[:, 2], f[:, 0], f[:, 1]])
    order = np.argsort(inv, kind="stable"); iv = inv[order]; ov = o[order]; first = np.r_[True, iv[1:] != iv[:-1]]
    opp[iv[first], 0] = ov[first]; second = np.r_[False, (iv[1:] == iv[:-1])]; opp[iv[second], 1] = ov[second]
    rim = c == 1; inner = c == 2; odd = c > 2
    deg = np.bincount(u.ravel(), minlength=n).astype(float); onrim = np.zeros(n, bool); onrim[u[rim | odd].ravel()] = True
    beta = np.where(deg == 3, 3 / 16, 3 / (8 * np.maximum(deg, 1)))
    re = u[rim | odd]; rd = np.bincount(re.ravel(), minlength=n)
    def apply(a):
        sh = (-1,) + (1,) * (a.ndim - 1)
        mid = (a[u[:, 0]] + a[u[:, 1]]) / 2
        mid[inner] = .375 * (a[u[inner, 0]] + a[u[inner, 1]]) + .125 * (a[opp[inner, 0]] + a[opp[inner, 1]])
        s = np.zeros_like(a); np.add.at(s, u[:, 0], a[u[:, 1]]); np.add.at(s, u[:, 1], a[u[:, 0]])
        v = a * (1 - deg * beta).reshape(sh) + s * beta.reshape(sh)
        r = np.zeros_like(a); np.add.at(r, re[:, 0], a[re[:, 1]]); np.add.at(r, re[:, 1], a[re[:, 0]])
        ok = onrim & (rd == 2); v[ok] = .75 * a[ok] + .125 * r[ok]; bad = onrim & (rd != 2); v[bad] = a[bad]
        return np.concatenate([v, mid])
    nf = np.concatenate([np.stack(t, 1) for t in ((f[:, 0], mids[:, 0], mids[:, 2]), (mids[:, 0], f[:, 1], mids[:, 1]), (mids[:, 2], mids[:, 1], f[:, 2]), (mids[:, 0], mids[:, 1], mids[:, 2]))])
    return nf, apply

def lift(uv):
    a, b, c = uv[:, 0], uv[:, 1], uv[:, 2]; ab, bc, ca = (a + b) / 2, (b + c) / 2, (c + a) / 2
    return np.concatenate([np.stack(t, 1) for t in ((a, ab, ca), (ab, b, bc), (ca, bc, c), (ab, bc, ca))])

def finer(s, levels, fix=3, keep=.8):
    """s: dict p,w,x (per welded vertex), f, uv (per corner), extra per-face arrays under 'face'"""
    p, w, x, f, uv = s["p"], s["w"], s["x"], s["f"], s["uv"]; face = dict(s.get("face", {})); n0 = len(p)
    steps = []; g, n = f, n0
    for _ in range(levels): g, ap = loop(g, n); steps.append(ap); n = int(g.max()) + 1 if len(g) else n; n = max(n, n)
    def run(a):
        for ap in steps: a = ap(a)
        return a
    ctrl = p.copy()
    for _ in range(fix): ctrl += keep * (p - run(ctrl)[:n0])
    out = dict(p=run(ctrl), w=run(w), x=run(x), f=g)
    for _ in range(levels): uv = lift(uv)
    out["uv"] = uv; out["face"] = {k: np.tile(v, 4 ** levels) for k, v in face.items()}
    out["w"] = np.maximum(out["w"], 0); out["w"] /= out["w"].sum(1, keepdims=True); return out

def compact(s, keep):
    f = s["f"][keep]; ids, inv = np.unique(f, return_inverse=True); out = {k: v[ids] for k, v in s.items() if k not in ("f", "uv", "face")}
    out["f"] = inv.reshape(-1, 3); out["uv"] = s["uv"][keep]; out["face"] = {k: v[keep] for k, v in s.get("face", {}).items()}; return out

def cut(s, t, at):
    """slide vertices onto the t == at line and return the low side; uv follows by barycentric edge slide"""
    f = s["f"]; u, inv, _, _ = edges(f); d = t - at; cross = d[u[:, 0]] * d[u[:, 1]] < 0; e = u[cross]
    near = np.abs(d[e]).argmin(1); a = e[np.arange(len(e)), near]; b = e[np.arange(len(e)), 1 - near]; k = np.abs(d[a]) / (np.abs(d[a]) + np.abs(d[b]))
    best = {}
    for i in np.argsort(-k): best[a[i]] = (b[i], k[i])
    ids = np.array(list(best)); to = np.array([v[0] for v in best.values()]); k = np.array([v[1] for v in best.values()]); old = {n: s[n].copy() for n in ("p", "w", "x")}
    uv = s["uv"].copy(); look = np.full(len(d), -1); look[ids] = to; kk = np.zeros(len(d)); kk[ids] = k
    # uv gradient per face
    P = s["p"]
    for c in range(3):
        v = f[:, c]; m = look[v] >= 0; fi = np.where(m)[0]
        if not len(fi): continue
        tri = f[fi]; A, B_, C = P[tri[:, 0]], P[tri[:, 1]], P[tri[:, 2]]; q = P[v[fi]] + (P[look[v[fi]]] - P[v[fi]]) * kk[v[fi]][:, None]
        e0, e1, e2 = B_ - A, C - A, q - A; d00, d01, d11, d20, d21 = [(i * j).sum(1) for i, j in ((e0, e0), (e0, e1), (e1, e1), (e2, e0), (e2, e1))]; den = np.maximum(d00 * d11 - d01 * d01, 1e-14)
        y = (d11 * d20 - d01 * d21) / den; z = (d00 * d21 - d01 * d20) / den; b3 = np.clip(np.stack([1 - y - z, y, z], 1), -1, 2)
        uv[fi, c] = np.einsum("ij,ijk->ik", b3, s["uv"][fi])
    out = dict(s); out["uv"] = uv
    for n in old: a_ = old[n].copy(); a_[ids] = old[n][ids] + (old[n][to] - old[n][ids]) * k[:, None]; out[n] = a_
    d2 = d.copy(); d2[ids] = 0
    return compact(out, (d2[f] <= 1e-9).all(1) & (d2[f] < 0).any(1))

def rims(f):
    """ordered boundary loops, following face winding"""
    u, inv, c, e = edges(f); r = e[c[inv] == 1]; nxt = {}
    for a, b in r: nxt.setdefault(a, []).append(b)
    loops = []
    while nxt:
        a = next(iter(nxt)); path = [a]
        while a in nxt:
            b = nxt[a].pop(); 
            if not nxt[a]: del nxt[a]
            a = b
            if a == path[0]: break
            path.append(a)
        loops.append(np.array(path))
    return loops

def near(p, f, src):
    """graph distance from src vertices"""
    import heapq
    u, _, _, _ = edges(f); l = np.linalg.norm(p[u[:, 0]] - p[u[:, 1]], axis=1); adj = [[] for _ in range(len(p))]
    for (a, b), d in zip(u.tolist(), l.tolist()): adj[a].append((b, d)); adj[b].append((a, d))
    D = np.full(len(p), 9.); h = [(0., int(s)) for s in src]; D[src] = 0
    while h:
        d, a = heapq.heappop(h)
        if d > D[a]: continue
        for b, w in adj[a]:
            if d + w < D[b]: D[b] = d + w; heapq.heappush(h, (d + w, b))
    return D

def calm(a, f, n, k=.5, pin=None):
    u, _, c, _ = edges(f); deg = np.bincount(u.ravel(), minlength=len(a)).astype(float).reshape((-1,) + (1,) * (a.ndim - 1))
    for _ in range(n):
        s = np.zeros_like(a); np.add.at(s, u[:, 0], a[u[:, 1]]); np.add.at(s, u[:, 1], a[u[:, 0]]); b = a + k * (s / np.maximum(deg, 1) - a)
        a = b if pin is None else np.where(pin, a, b)
    return a
def pieces(f, n):
    r = np.arange(n)
    def find(a):
        while r[a] != a: r[a] = r[r[a]]; a = r[a]
        return a
    for t in f:
        a, b, c = map(find, t); m = min(a, b, c); r[a] = r[b] = r[c] = m
    return np.array([find(i) for i in range(n)])
