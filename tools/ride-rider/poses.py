"""Key poses authored as targets on the scooter and solved with IK. Metres, y up, riding towards -z, origin on the ground under the rear axle line."""
import numpy as np
from body import *

DECK = 0.126                       # rubber mat above the ground
SOLE = 0.030                       # shoe sole under the bare heel
FEET = {".L": ((-0.125, -0.425), -.12), ".R": ((0.128, -0.415), .13)}    # ankle x, z and yaw of the toes: 0 points ahead, positive to the right
STEER = 0.42                       # handlebar angle at full lock
STEM = np.array([0, 0.33, -0.815]), np.array([0, 0.95971, 0.281])        # steering axis, from the first-person scooter's rig
RAKE = 0.12
D = np.pi / 180


def facing(yaw):                   # rest body faces +z; yaw 0 turns it to -z, +90 deg to +x
    return ry(np.pi - yaw)


def bars(steer):                   # rotation and offset of everything mounted on the tiller
    f, a = STEM; R = axis(a, steer) @ rx(RAKE); return R, f - R @ f


def foot_target(body, s, board=None):
    (x, z), yaw = FEET[s]; a = body.at("foot" + s); return np.array([x, DECK + SOLE + a[1], z]), facing(yaw)


def two_bone(a, t, l1, l2, pole):
    d = t - a; n = np.linalg.norm(d); m = np.clip(n, abs(l1 - l2) + 1e-4, (l1 + l2) * .9985); u = d / n
    c = (l1 * l1 + m * m - l2 * l2) / (2 * l1 * m); s = np.sqrt(max(0, 1 - c * c))
    q = pole - u * (pole @ u); q = norm(q)
    return a + u * c * l1 + q * s * l1, a + u * m


def frame(d, side):                # orthonormal frame from a direction and a side hint
    y = norm(d); z = norm(np.cross(side, y)); x = np.cross(y, z); return np.stack([x, y, z], 1)


def limb(body, R, p, up1, up2, lo1, lo2, end, target, pole, endR, hinge):
    """Two-segment IK writing world rotations, with twist shared along the segments. hinge: rest bend axis."""
    i = IDX
    a = p[i[up1]]; ha, hb, hc = body.head[i[up1]], body.head[i[lo1]], body.head[i[end]]
    l1, l2 = np.linalg.norm(hb - ha), np.linalg.norm(hc - hb)
    b, c = two_bone(a, target, l1, l2, pole)
    ax = np.cross(b - a, c - b)
    if np.linalg.norm(ax) < 1e-5: ax = np.cross(b - a, pole)
    ax = norm(ax)
    U = frame(b - a, ax) @ frame(hb - ha, hinge).T
    L = frame(c - b, ax) @ frame(hc - hb, hinge).T
    par = R[UP[i[up1]]]
    # upper: the first half keeps half the twist the shoulder or hip would need
    S = swing(par @ (hb - ha), b - a) @ par
    tw = U @ S.T
    R[i[up1]] = part(tw, .5) @ S; R[i[up2]] = U
    R[i[lo1]] = L
    dirn = norm(c - b); rel = endR @ L.T; r = log(rel); tw = axis(dirn, (r @ dirn) * .55)
    R[i[lo2]] = tw @ L; R[i[end]] = endR


def solve(body, k):
    """k: dict of targets. Returns world rotations, heads and parent-relative rotations."""
    n = len(BONES); R = np.tile(np.eye(3), (n, 1, 1)); p = np.zeros((n, 3)); board = None
    pel, chest, head = k["pelvisR"], k["chestR"], k["headR"]
    R[0] = pel; p[0] = k["pelvis"]
    def place(b):
        j = IDX[b]; u = UP[j]; p[j] = p[u] + R[u] @ body.step[j]
    rel = pel.T @ chest; names = ["spine05", "spine04", "spine03", "spine02", "spine01"]; share = np.cumsum([.18, .24, .24, .2, .14])
    for b, f in zip(names, share): R[IDX[b]] = pel @ part(rel, f); place(b)
    rel = chest.T @ head
    for b, f in zip(["neck01", "neck02", "neck03", "head"], [.28, .55, .8, 1]): R[IDX[b]] = chest @ part(rel, f); place(b)
    for s, o in ((".L", 1), (".R", -1)):
        t = k["hand" + s]; b = "clavicle" + s
        place(b); up, fwd = t.get("shrug", (0, 0))
        R[IDX[b]] = chest @ rz(o * up) @ ry(-o * fwd); place("upperarm01" + s)
        limb(body, R, p, "upperarm01" + s, "upperarm02" + s, "lowerarm01" + s, "lowerarm02" + s, "wrist" + s, t["at"], norm(t["elbow"]), t["R"], np.array([0, -o, 0.]) if False else np.array([0., -o * 1., 0.]))
        for b in ["upperarm02", "lowerarm01", "lowerarm02", "wrist"]: place(b + s)
        W = R[IDX["wrist" + s]]; curl = t.get("curl", .5); spread = t.get("spread", .05)
        A, B, C = (body.at(x + s) for x in ("wrist", "finger2-1", "finger5-1"))
        nrm = norm(np.cross(B - A, C - A)) * o       # out of the back of the hand or palm
        for f in range(1, 6):
            base = body.at(f"finger{f}-1{s}"); tip = body.tail[IDX[f"finger{f}-3{s}"]]; d = norm(tip - base)
            ax = norm(np.cross(d, nrm)); cur = curl[f - 1] if hasattr(curl, "__len__") else curl
            for j in range(1, 4):
                b = f"finger{f}-{j}{s}"; ang = cur * ([.95, 1.25, .85][j - 1] if f > 1 else [-.62, .28, .45][j - 1])
                a2 = ax if f > 1 else norm(ax * .6 + norm(C - B) * -.0)
                L = axis(a2, -ang)
                if j == 1: L = axis(nrm, -spread * (3 - f) * o * (1 if f > 1 else 0)) @ L
                R[IDX[b]] = R[UP[IDX[b]]] @ L; place(b)
    for s in ".L", ".R":
        t = k.get("foot" + s); at, F = t if t else foot_target(body, s, board)
        place("upperleg01" + s)
        limb(body, R, p, "upperleg01" + s, "upperleg02" + s, "lowerleg01" + s, "lowerleg02" + s, "foot" + s, at, norm(k["knee" + s]), F, np.array([1., 0, 0]))
        for b in ["upperleg02", "lowerleg01", "lowerleg02", "foot", "toe"]:
            if b == "toe": R[IDX["toe" + s]] = F @ rx(-k.get("toe" + s, 0))
            place(b + s)
    local = np.array([R[i] if UP[i] < 0 else R[UP[i]].T @ R[i] for i in range(n)])
    return R, p, local


def hand(s, fingers, palm):
    """World rotation of a hand from where its fingers and its palm point. Set after the body is known."""
    return ("aim", s, norm(fingers), norm(palm))


def finish(body, k):
    for s, o in ((".L", 1), (".R", -1)):
        t = k["hand" + s]
        if isinstance(t["R"], tuple):
            _, _, f, m = t["R"]; A, B, C, M = (body.at(x + s) for x in ("wrist", "finger2-1", "finger5-1", "finger3-1"))
            f0 = norm(M - A); n0 = -np.cross(B - A, C - A) * o; n0 = norm(n0 - f0 * (n0 @ f0)); m = norm(m - f * (m @ f))
            t["R"] = np.stack([f, m, np.cross(f, m)], 1) @ np.stack([f0, n0, np.cross(f0, n0)], 1).T
    return solve(body, k)


def trunk(yaw, fwd, side):         # facing yaw, folded forward by fwd, leaning to the rider's own left by side; degrees
    return facing(yaw * D) @ rz(-side * D) @ rx(fwd * D)


V = np.array
KNEES = {"knee.L": V([-.16, 1, -.9]), "knee.R": V([.16, 1, -.9])}


def grip(s, steer, elbow, shrug=(0, 0)):
    """A fist round the lower bar of the loop."""
    o = -1 if s == ".L" else 1; R, t = bars(steer); w = V([o * .197, 1.002, -.424])
    return dict(at=R @ w + t, elbow=elbow, R=("aim", s, norm(R @ norm([-o * .10, .10, -.99])), norm(R @ norm([-o * .10, -.99, -.10]))), curl=[.62, .96, 1.0, 1.04, 1.08], spread=.035, shrug=shrug)


def keys(body):
    K = {}
    def add(n, pel, pelR, chest, head, steer=0, el=(.34, -.90, .34), shrug=(.060, .02), **o):
        K[n] = dict(pelvis=V(pel), pelvisR=trunk(*pelR), chestR=trunk(*chest), headR=trunk(*head), **KNEES,
            **{"hand.L": grip(".L", steer, V([-el[0], el[1], el[2]]), shrug), "hand.R": grip(".R", steer, V(el), shrug)}); K[n].update(o)
    add("sit", [0, .688, .050], (0, -12, 0), (0, 9, 0), (0, 3, 0))
    add("leanL", [-.020, .690, .045], (2, -6, 8), (15, 20, 26), (12, 6, 13), steer=1 * STEER)
    add("leanR", [.020, .690, .045], (-2, -6, -8), (-15, 20, -26), (-12, 6, -13), steer=-1 * STEER)
    add("rush", [0, .692, .030], (0, 13, 0), (0, 31, 0), (0, 7, 0), el=(.40, -.86, .46), shrug=(.055, .11))
    add("brake", [0, .686, .062], (0, -20, 0), (0, -7, 0), (0, 9, 0), el=(.36, -.95, .22), shrug=(.070, .13))
    add("wave", [0, .688, .050], (0, -12, 0), (-5, 7, -5), (-10, 0, -3), **{"hand.L": dict(at=V([-.455, 1.475, -.10]), elbow=V([-.55, -.90, .25]), R=hand(".L", [-.22, .95, -.12], [.18, .10, -.97]), curl=[.12, .10, .08, .10, .14], spread=.13, shrug=(.22, 0))})
    # off the scooter: upright with the arms down, and upright with both arms out ahead
    hip = facing(0) @ body.head[IDX["root"]] - [0, .012, 0]; ankle = {s: body.at("foot" + s) for s in (".L", ".R")}
    up = {"knee.L": V([-.12, .1, -1]), "knee.R": V([.12, .1, -1]), **{"foot" + s: (facing(0) @ (a * [.84, 1, 1]), facing(-.13 if s == ".L" else .13)) for s, a in ankle.items()}}
    down = lambda s, o: dict(at=V([o * .285, .835, -.045]), elbow=V([o * .55, .1, 1]), R=hand(s, [o * .10, -.97, -.18], [-o * .97, -.1, -.1]), curl=[.25, .42, .48, .54, .6], spread=.05, shrug=(-.03, .03))
    out = lambda s, o: dict(at=V([o * .34, 1.47, -.50]), elbow=V([o * .40, -.90, .2]), R=hand(s, [o * .10, .25, -.96], [-o * .2, -.95, -.25]), curl=[.15, .2, .22, .24, .3], spread=.12, shrug=(.08, .16))
    add("stand", hip, (0, 0, 0), (0, 2, 0), (0, 3, 0), **up, **{"hand.L": down(".L", -1), "hand.R": down(".R", 1)})
    add("reach", hip, (0, 4, 0), (0, 10, 0), (0, 0, 0), **up, **{"hand.L": out(".L", -1), "hand.R": out(".R", 1)})
    return K


def resolve(body, k): return finish(body, k)
