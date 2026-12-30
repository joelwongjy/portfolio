"""The skin atlas: MakeHuman's young male skins (CC0) blended, regraded and repacked so head, neck, hands, arms and shins fill the sheet."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
# name: source rectangle on the MakeHuman sheet (left, top, right, bottom from the top left), place on the atlas, scale
LAY = dict(head=((.632, .176, .998, .858), (.004, .012), 1.42), hand=((.355, .797, .560, .994), (.530, .006), 2.25), arm=((.003, .10, .218, .275), (.530, .462), 1.50), leg=((.12, .595, .338, .838), (.530, .735), 1.05), neck=((.262, .036, .500, .19), (.762, .735), .98))


def place(uv, tag):
    """MakeHuman corner uvs (origin bottom left) of whole triangles to the atlas (origin top left); mirrored limbs share one side. tag: 0 head, 1 neck, 2 hand, 3 arm, 4 leg."""
    u = np.stack([uv[..., 0], 1 - uv[..., 1]], -1).copy(); names = ["head", "neck", "hand", "arm", "leg"]; c = u.mean(1)
    for i, n in enumerate(names):
        k = tag == i; (x0, y0, x1, y1), (px, py), s = LAY[n]
        if n == "hand": f = k & (c[:, 0] > .5622); u[f, :, 0] = 1.12441 - u[f, :, 0]
        if n in ("arm", "leg"): f = k & (c[:, 0] > .3805); u[f, :, 0] = .7610605 - u[f, :, 0]
        q = u[k]; u[k] = np.stack([(np.clip(q[..., 0], x0, x1) - x0) * s + px, (np.clip(q[..., 1], y0, y1) - y0) * s + py], -1)
    return u


def seams():
    """Atlas positions that meet on the body: pairs of uvs for the same point on two islands."""
    from person import Body, skin_parts; b = Body(); v, w, t, tu, tag = skin_parts(b); g = tag[t].mean(1); c = v[t].mean(1); u = tu.mean(1)
    part = parts(g, c, u); at = place(tu, part).reshape(-1, 2); vi = t.ravel(); k = np.unique(np.round(np.column_stack([vi, at * 4096])).astype(int), axis=0); same = np.nonzero(k[1:, 0] == k[:-1, 0])[0]; A, B = k[same, 1:] / 4096, k[same + 1, 1:] / 4096; far = np.linalg.norm(A - B, axis=1) > .004; return A[far], B[far]


def parts(g, c, u):
    p = np.where(g[:, 2] > .5, 2, np.where(u[:, 0] > .632, 0, np.where(g[:, 3] > .5, 4, np.where((g[:, 1] > .5) & (np.abs(c[:, 0]) > .17), 3, 1)))); return np.where((g[:, 2] <= .5) & (np.abs(c[:, 0]) > .2) & (c[:, 1] > .8), np.where((u[:, 1] < .21), 2, 3), p)


def bake(N=2048):
    import bpy; from numpy.lib.stride_tricks import sliding_window_view
    def load(p): im = bpy.data.images.load(p); im.colorspace_settings.name = "Non-Color"; a = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(im.size[1], im.size[0], 4)[::-1, :, :3]
    def save(p, a): h, w = a.shape[:2]; im = bpy.data.images.new("o", w, h, alpha=False); im.colorspace_settings.name = "Non-Color"; im.pixels.foreach_set(np.concatenate([a[::-1], np.ones((h, w, 1))], 2).astype(np.float32).ravel()); im.filepath_raw = p; im.file_format = "PNG"; im.save()
    def blur(a, r):
        for ax in (0, 1):
            for _ in range(3): c = np.cumsum(np.concatenate([np.repeat(np.take(a, [0], ax), r + 1, ax), a, np.repeat(np.take(a, [-1], ax), r, ax)], ax), ax); n = a.shape[ax]; a = (np.take(c, np.arange(2 * r + 1, 2 * r + 1 + n), ax) - np.take(c, np.arange(n), ax)) / (2 * r + 1)
        return a
    def look(im, x, y): h, w = im.shape[:2]; x = np.clip(x * w - .5, 0, w - 1.001); y = np.clip(y * h - .5, 0, h - 1.001); i, j = x.astype(int), y.astype(int); f, g = (x - i)[..., None], (y - j)[..., None]; return (im[j, i] * (1 - f) + im[j, i + 1] * f) * (1 - g) + (im[j + 1, i] * (1 - f) + im[j + 1, i + 1] * f) * g
    D = os.environ["RIDER_DL"] + "/sys/skins/"; W = os.environ["RIDER_WORK"]; pub = os.path.dirname(os.path.abspath(__file__)) + "/../../public/scooter/"
    src = load(D + "young_asian_male/young_lightskinned_male_diffuse3.png") * .55 + load(D + "young_caucasian_male/young_lightskinned_male_diffuse.png") * .45; hc, hn = load(W + "/skin_c.png"), load(W + "/skin_n.png")
    plain = src[300:700, 500:900].mean((0, 1)); src[1500:, 1985:] = plain
    C = np.zeros((N, N, 3), np.float32) + src[300:700, 500:900].mean((0, 1)); NR = np.zeros((N, N, 3), np.float32) + [.5, .5, .5]; g = np.random.default_rng(5)
    noise = lambda r: (lambda a: (a - a.mean()) / a.std())(blur(g.normal(size=(N, N)).astype(np.float32), r))
    for n, ((x0, y0, x1, y1), (px, py), s) in LAY.items():
        X = np.arange(int(px * N), min(N, int((px + (x1 - x0) * s) * N))); Y = np.arange(int(py * N), min(N, int((py + (y1 - y0) * s) * N))); xx, yy = np.meshgrid(((X + .5) / N - px) / s + x0, ((Y + .5) / N - py) / s + y0); c = look(src, xx, yy)
        if n == "hand":
            hx, hy = (xx - .357491) / .250422, (yy - .7409) / .250422; h = look(hc, hx, hy); c = h / h.mean((0, 1)) * blur(c, 40).mean((0, 1)) ** 1.0; c = c.mean((0, 1)) + (c - c.mean((0, 1))) * 1.15; nn = (look(hn, hx, hy)[..., :2] - .5) * [1, -1]
        if n in ("leg", "arm", "neck", "hand"): c = c * (plain * [.97, .96, .95] / c.reshape(-1, 3).mean(0)) ** .75
        if n in ("hand", "arm"): c = c * np.clip(plain * [.97, .955, .945] / blur(c, 60), .6, 1.7) ** .7
        l = c.mean(-1); hp = l - blur(l, 9)
        if n != "hand": hp = np.clip(hp, -.06, .06) * 1.0 + .5 * np.clip(l - blur(l, 3), -.03, .03); gy, gx = np.gradient(hp * (5.5 if n == "head" else 7)); nn = np.stack([-gx, -gy], -1)          # raised light, sunken dark
        C[np.ix_(Y, X)] = c; NR[np.ix_(Y, X)] = np.concatenate([nn + .5, np.full(nn.shape[:2] + (1,), .56 if n == "head" else .62) - np.clip(hp, -.05, .05)[..., None] * 1.2], -1)
    # regrade: a light tan, redder where blood sits near the surface, fine freckling and mottling no two texels share
    lum = C.mean(-1, keepdims=True); tone = np.array([.735, .525, .400]); mean = C.reshape(-1, 3)[::7].mean(0); C = tone * (C / mean) ** [.82, .92, 1.0]
    m1, m2, m3 = noise(14), noise(46), noise(2); C *= 1 + m1[..., None] * [.010, .018, .022] + m2[..., None] * [.012, .022, .026] + m3[..., None] * .010
    f = np.clip(noise(3) - 2.35, 0, 1)[..., None]; C *= 1 - f * [.16, .26, .30]; NR[..., 2] += m1 * .012 + m3 * .012
    # heal the joins: both sides of every seam move to their shared colour, fading out into the island, and lose their relief there
    A, B = seams(); soft = blur(C, 7); uv = np.concatenate([A, B]); a, b_ = look(soft, *A.T), look(soft, *B.T); r = np.concatenate([b_ / a, a / b_]) ** .5; M = 256; num = np.zeros((M, M, 3)); den = np.zeros((M, M)); yy, xx = (np.mgrid[0:M, 0:M] + .5) / M; near = np.full((M, M), 9.)
    for (x, y), q in zip(uv, np.log(np.clip(r, .6, 1.6))): d2 = (xx - x) ** 2 + (yy - y) ** 2; w = np.exp(-d2 / .012 ** 2); num += w[..., None] * q; den += w; near = np.minimum(near, d2)
    near = np.sqrt(near); G = (num / (den + 1e-9)[..., None]) * (np.exp(-(np.maximum(near - .006, 0) / .035) ** 2) * (den > 1e-8))[..., None]; X, Y = np.meshgrid((np.arange(N) + .5) / N, (np.arange(N) + .5) / N); C *= np.exp(look(G, X, Y)); k = look(near[..., None], X, Y); NR[..., :2] = .5 + (NR[..., :2] - .5) * np.clip(k / .03, .15, 1); print("seams", len(A), np.abs(np.log(r)).max())
    save(W + "/skin_c_out.png", np.clip(C, 0, 1)); save(W + "/skin_n_out.png", np.clip(NR, 0, 1)); print("skin atlas", C.mean((0, 1)))


if __name__ == "__main__": bake()
