"""Body, rig and forward kinematics for the rider. MakeHuman base mesh, rig and weights (CC0)."""
import gzip, json, os
import numpy as np

DL = os.environ.get("RIDER_DL")
OUT = os.environ.get("RIDER_WORK")

BONES = ["root", "spine05", "spine04", "spine03", "spine02", "spine01", "neck01", "neck02", "neck03", "head"]
PARENT = {b: BONES[i - 1] for i, b in enumerate(BONES) if i}
FROM = {b: b for b in BONES}
for s in ".L", ".R":
    chain = ["clavicle", "upperarm01", "upperarm02", "lowerarm01", "lowerarm02", "wrist"]
    for i, b in enumerate(chain):
        BONES.append(b + s); PARENT[b + s] = chain[i - 1] + s if i else "spine01"
    for f in range(1, 6):
        for k in range(1, 4):
            BONES.append(f"finger{f}-{k}{s}"); PARENT[f"finger{f}-{k}{s}"] = f"finger{f}-{k-1}{s}" if k > 1 else "wrist" + s
    leg = ["upperleg01", "upperleg02", "lowerleg01", "lowerleg02", "foot", "toe"]
    for i, b in enumerate(leg):
        BONES.append(b + s); PARENT[b + s] = leg[i - 1] + s if i else "root"
IDX = {b: i for i, b in enumerate(BONES)}
UP = np.array([-1 if b == "root" else IDX[PARENT[b]] for b in BONES])


def _obj(path):
    v, vt, faces, groups, g = [], [], [], [], ""
    for line in open(path):
        p = line.split()
        if not p: continue
        if p[0] == "v": v.append([float(x) for x in p[1:4]])
        elif p[0] == "vt": vt.append([float(x) for x in p[1:3]])
        elif p[0] == "g": g = p[1]
        elif p[0] == "f":
            faces.append([[int(x) - 1 if x else 0 for x in q.split("/")[:2]] for q in p[1:]]); groups.append(g)
    return np.array(v), np.array(vt), faces, groups


def _target(name, v, w):
    for line in gzip.open(f"{DL}/{name}.target.gz", "rt"):
        p = line.split()
        if len(p) == 4 and p[0][0] != "#": v[int(p[0])] += w * np.array([float(x) for x in p[1:]])


def _simplify(b):
    """Which kept bone carries the weight of an original one."""
    s = b[-2:] if b[-2:] in (".L", ".R") else ""
    if b in IDX: return b
    if b.startswith("toe"): return "toe" + s
    if b.startswith("metacarpal"): return "wrist" + s
    if b.startswith("shoulder01"): return "clavicle" + s
    if b.startswith("pelvis"): return "root"
    if b.startswith("breast"): return "spine02"
    return "head"


class Body:
    def __init__(self, height=1.79):
        v, vt, faces, groups = _obj(f"{DL}/base.obj")
        _target("asian-male-young", v, .5); _target("caucasian-male-young", v, .5)
        _target("universal-male-young-maxmuscle-averageweight", v, .36)
        _target("male-young-averagemuscle-averageweight-idealproportions", v, .55)
        _target("male-young-averagemuscle-averageweight-maxheight", v, .12)
        body = [i for i, g in enumerate(groups) if g == "body"]
        used = np.unique([c[0] for i in body for c in faces[i]])
        k = height / (v[used, 1].max() - v[used, 1].min())
        v = v * k; v[:, 1] -= v[used, 1].min(); self.scale = k
        self.v, self.vt, self.faces, self.groups = v, vt, faces, groups
        self.quads = np.array([[c[0] for c in faces[i]] for i in body])
        self.quaduv = np.array([[c[1] for c in faces[i]] for i in body])
        rig = json.load(open(f"{DL}/rig.default.json"))
        vg = json.load(open(f"{DL}/basemesh_vertex_groups.json"))
        def joint(j):
            if j["strategy"] == "CUBE":
                ids = [i for a, b in vg[j["cube_name"]] for i in range(a, b + 1)]
            elif j["strategy"] == "MEAN": ids = j["vertex_indices"]
            else: ids = [j["vertex_index"]]
            return v[ids].mean(0)
        self.head = np.zeros((len(BONES), 3)); self.tail = np.zeros((len(BONES), 3))
        for b in BONES:
            src = "toe3-1" + b[-2:] if b.startswith("toe") else b
            if b == "root": self.head[0] = (joint(rig["upperleg01.L"]["head"]) + joint(rig["upperleg01.R"]["head"])) / 2 ; self.tail[0] = joint(rig["spine05"]["head"]); continue
            self.head[IDX[b]] = joint(rig[src]["head"]); self.tail[IDX[b]] = joint(rig[src]["tail"])
        raw = json.load(open(f"{DL}/weights.default.json"))["weights"]
        w = np.zeros((len(v), len(BONES)))
        for b, pairs in raw.items():
            if pairs: a = np.array(pairs); np.add.at(w[:, IDX[_simplify(b)]], a[:, 0].astype(int), a[:, 1])
        t = w.sum(1, keepdims=True); self.w = np.divide(w, t, out=np.zeros_like(w), where=t > 0)
        self.w[t[:, 0] == 0, 0] = 1
        self.shape()

    def shape(self):
        """A sturdier neck and shoulders, closed lips with a trace of a smile. step: how far each joint sits from its parent, the neck set lower and a little forward as on a man sitting."""
        v, w = self.v, self.w; ease = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); x, y, z = v[:, 0].copy(), v[:, 1].copy(), v[:, 2].copy(); ax, sg = np.abs(x), np.sign(x)
        arm = np.array([BONES[i][:-2] in ("upperarm01", "upperarm02", "lowerarm01", "lowerarm02", "wrist") or "finger" in BONES[i] for i in range(len(BONES))]); cl = np.array(["clavicle" in n for n in BONES])
        out = w[:, arm].sum(1) + .45 * w[:, cl].sum(1); v[:, 0] += sg * .013 * out; v[:, 1] += .012 * out
        for i in np.nonzero(arm)[0]: d = np.array([.013 if BONES[i][-1] == "L" else -.013, .012, 0]); self.head[i] += d; self.tail[i] += d
        # trapezius: fills the corner between neck and shoulder
        top = ease(1.40, 1.49, y) * ease(1.62, 1.54, y) * ease(.095, .05, z) * (y < 1.62); v[:, 1] += .031 * np.exp(-((ax - .100) / .050) ** 2) * top; v[:, 0] += sg * .008 * np.exp(-((ax - .065) / .03) ** 2) * top
        # the neck itself, up to the skull, leaving jaw and ears alone
        band = ease(1.45, 1.51, y) * ease(1.635, 1.585, y) * ease(.10, .045, z) * (ax < .075); v[:, 0] += x * .19 * band; v[:, 2] -= .010 * band * ease(.03, -.02, z)
        # mouth
        lip = (z > .135) & (ax < .04) & (y > 1.57) & (y < 1.635); up = y > 1.60185; fall = np.exp(-(ax / .024) ** 6) * lip; v[:, 1] += np.where(up, -.0014 * np.exp(-((y - 1.602) / .0075) ** 2), .0012 * np.exp(-((y - 1.6015) / .0075) ** 2)) * fall
        c = np.exp(-((ax - .0235) / .0095) ** 2 - ((y - 1.602) / .012) ** 2) * (z > .125); v[:, 1] += .0036 * c; v[:, 0] += sg * .0018 * c; v[:, 2] -= .0008 * c; v[:, 1] += .0012 * np.exp(-((ax - .036) / .014) ** 2 - ((y - 1.625) / .016) ** 2) * (z > .10)
        self.step = np.array([self.head[i] - self.head[u] if u >= 0 else self.head[i] for i, u in enumerate(UP)])
        for b, dy, dz in (("neck01", -.013, .006), ("neck02", -.005, .003), ("neck03", -.010, .006), ("head", -.006, .005)): self.step[IDX[b]] += [0, dy, dz]

    def at(self, b): return self.head[IDX[b]]


# ------------------------------------------------------------------ rotations
def norm(a): a = np.asarray(a, float); return a / (np.linalg.norm(a) + 1e-12)
def axis(a, t):
    a = norm(a); c, s = np.cos(t), np.sin(t); x, y, z = a
    K = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]]); return np.eye(3) + s * K + (1 - c) * K @ K
def rx(t): return axis([1, 0, 0], t)
def ry(t): return axis([0, 1, 0], t)
def rz(t): return axis([0, 0, 1], t)
def swing(a, b):
    a, b = norm(a), norm(b); c = np.cross(a, b); d = a @ b
    if np.linalg.norm(c) < 1e-9: return np.eye(3) if d > 0 else axis(np.cross(a, [1, .01, 0]), np.pi)
    return axis(c, np.arctan2(np.linalg.norm(c), d))
def log(R):
    c = np.clip((np.trace(R) - 1) / 2, -1, 1); t = np.arccos(c)
    if t < 1e-7: return np.zeros(3)
    if np.pi - t < 1e-4: A = (R + np.eye(3)) / 2; k = int(np.argmax(np.diag(A))); return norm(A[:, k]) * t
    return t / (2 * np.sin(t)) * np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]])
def part(R, k): r = log(R); t = np.linalg.norm(r); return np.eye(3) if t < 1e-9 else axis(r, t * k)
def quat(R):
    r = log(R); t = np.linalg.norm(r)
    if t < 1e-9: return np.array([0, 0, 0, 1.])
    return np.r_[norm(r) * np.sin(t / 2), np.cos(t / 2)]


def fk(body, local, root):
    """World rotation and head of every bone from parent-relative rotations (rest frames are all identity)."""
    n = len(BONES); R = np.zeros((n, 3, 3)); p = np.zeros((n, 3))
    for i in range(n):
        u = UP[i]
        if u < 0: R[i] = local[i]; p[i] = root
        else: R[i] = R[u] @ local[i]; p[i] = p[u] + R[u] @ body.step[i]
    return R, p


def matrices(body, R, p):
    return np.concatenate([R, (p - np.einsum("ijk,ik->ij", R, body.head))[:, :, None]], 2)
def blend(w, M): return np.einsum("ij,jkl->ikl", w, M)
def skin(v, w, M): b = blend(w, M); return np.einsum("ijk,ik->ij", b[:, :, :3], v) + b[:, :, 3]
def unskin(q, w, M): b = blend(w, M); return np.linalg.solve(b[:, :, :3], (q - b[:, :, 3])[..., None])[..., 0]
